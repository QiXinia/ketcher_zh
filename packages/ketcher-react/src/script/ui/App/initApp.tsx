/****************************************************************************
 * Copyright 2021 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 ***************************************************************************/

import {
  AppContext,
  ErrorsContext,
  SettingsContext,
} from './../../../contexts';
import type { StructService } from 'ketcher-core';

import App from './App.container';
import { Provider } from 'react-redux';
import type { ReactElement } from 'react';
import type { Root } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../i18n';
import createStore, { setServer } from '../state';
import { initKeydownListener, removeKeydownListener } from '../state/hotkeys';
import { initResize } from '../state/toolbar';
import { initMouseListener, removeMouseListeners } from '../state/mouse';

function initApp(
  prevKetcherId: string,
  ketcherId: string,
  element: HTMLDivElement | null,
  appRoot: Root,
  staticResourcesUrl: string,
  options: any,
  server: StructService,
  resolve: (args: {
    editor: any;
    setServer: (server: StructService) => void;
  }) => void,
  togglerComponent?: ReactElement,
) {
  // hack to return server setter to Editor.tsx
  // because it does not have access to store
  // eslint-disable-next-line prefer-const
  let getServerSetter: () => (structService: StructService) => void;

  const setEditor = (editor) => {
    const setServer = getServerSetter();
    resolve({ editor, setServer });
  };
  const store = createStore(options, server, setEditor);

  getServerSetter = () => {
    return (structService: StructService) => {
      store.dispatch(setServer(structService));
    };
  };

  store.dispatch(initKeydownListener(element));
  store.dispatch(initMouseListener(element));
  store.dispatch(initResize());

  const renderApp = () => {
    appRoot.render(
      <I18nextProvider i18n={i18n}>
        <Provider store={store}>
          <SettingsContext.Provider value={{ staticResourcesUrl }}>
            <ErrorsContext.Provider
              value={{ errorHandler: options.errorHandler }}
            >
              <AppContext.Provider
                value={{
                  ketcherId,
                  prevKetcherId,
                }}
              >
                <App togglerComponent={togglerComponent} />
              </AppContext.Provider>
            </ErrorsContext.Provider>
          </SettingsContext.Provider>
        </Provider>
      </I18nextProvider>,
    );
  };

  // App subscribes to i18next itself and keyed control clusters re-render on
  // language change, so the editor instance and canvas stay mounted.
  renderApp();

  return () => {
    store.dispatch(removeKeydownListener(element));
    store.dispatch(removeMouseListeners(element));
  };
}

export { initApp };
