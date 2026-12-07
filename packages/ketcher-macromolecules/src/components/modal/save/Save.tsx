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

import { useEffect, useState } from 'react';

import { Modal } from 'components/shared/modal';
import { Option } from 'components/shared/dropDown/dropDown';
import { TextArea } from 'components/shared/TextArea';
import { TextInputField } from 'components/shared/textInputField';
import { getPropertiesByFormat, SupportedFormats } from 'helpers/formats';
import { ActionButton } from 'components/shared/actionButton';
import { IconButton, IndigoProvider, i18n } from 'ketcher-react';
import {
  ChemicalMimeType,
  KetSerializer,
  StructService,
  KetcherLogger,
  getSvgFromDrawnStructures,
  isClipboardAPIAvailable,
  legacyCopy,
  isHelmCompatible,
  provideEditorInstance,
} from 'ketcher-core';
import { saveAs } from 'file-saver';
import { RequiredModalProps } from '../modalContainer';
import { LoadingCircles } from '../Open/AnalyzingFile/LoadingCircles';
import {
  Form,
  Loader,
  PreviewContainer,
  Row,
  StyledDropdown,
  stylesForExpanded,
  SvgPreview,
} from './Save.styles';
import styled from '@emotion/styled';
import { useAppDispatch } from 'hooks';
import { openErrorModal } from 'state/modal';
// TODO: Make it type safe by using `SupportedFormats` as id
const options: Array<Option> = [
  { id: 'ket', label: 'formatProperties.ket' },
  { id: 'mol', label: 'formatProperties.molV3000' },
  { id: 'sequence', label: 'formatProperties.sequence-1-letter' },
  { id: 'sequence-3-letter', label: 'formatProperties.sequence-3-letter' },
  { id: 'fasta', label: 'formatProperties.fasta' },
  { id: 'idt', label: 'formatProperties.idt' },
  { id: 'axo-labs', label: 'formatProperties.axoLabs' },
  { id: 'svg', label: 'formatProperties.svg' },
  { id: 'helm', label: 'formatProperties.helm' },
  { id: 'biln', label: 'formatProperties.biln' },
];

const formatDetector = {
  mol: ChemicalMimeType.Mol,
  fasta: ChemicalMimeType.FASTA,
  sequence: ChemicalMimeType.SEQUENCE,
  'sequence-3-letter': ChemicalMimeType.PeptideSequenceThreeLetter,
  idt: ChemicalMimeType.IDT,
  'axo-labs': ChemicalMimeType.AXOLABS,
  helm: ChemicalMimeType.HELM,
  biln: ChemicalMimeType.BILN,
};

const StyledModal = styled(Modal)({
  '& div.MuiPaper-root': {
    background: 'white',
    minHeight: '400px',
    minWidth: '430px',
  },

  '& .MuiDialogContent-root': {
    overflow: 'hidden',
    height: '100%',
  },
});

export const Save = ({
  onClose,
  isModalOpen,
}: RequiredModalProps): JSX.Element => {
  const dispatch = useAppDispatch();
  const [currentFileFormat, setCurrentFileFormat] =
    useState<SupportedFormats>('ket');
  const [currentFileName, setCurrentFileName] = useState('ketcher');
  const [struct, setStruct] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [svgData, setSvgData] = useState<string | undefined>();
  const indigo = IndigoProvider.getIndigo() as StructService;
  const editor = provideEditorInstance();

  const handleSelectChange = async (fileFormat) => {
    setCurrentFileFormat(fileFormat);
    const ketSerializer = new KetSerializer();
    const serializedKet = ketSerializer.serialize(
      editor.drawingEntitiesManager.micromoleculesHiddenEntities.clone(),
      editor.drawingEntitiesManager,
    );
    setSvgData(undefined);
    if (fileFormat === 'ket') {
      setStruct(serializedKet);
      return;
    }
    if (fileFormat === 'svg') {
      // Get Ketcher root element offset for SVG positioning
      const ketcherRootRect = editor.ketcherRootElementBoundingClientRect;
      const ketcherRootOffsetX = ketcherRootRect?.x || 0;
      const ketcherRootOffsetY = ketcherRootRect?.y || 0;

      const svgData = getSvgFromDrawnStructures(editor.canvas, 'preview', {
        horizontal: ketcherRootOffsetX,
        vertical: ketcherRootOffsetY,
      });
      setSvgData(svgData);
      return;
    }
    if (fileFormat === 'helm') {
      if (editor.drawingEntitiesManager.molecules.length > 0) {
        editor.events.error.dispatch(i18n.t('save.inlineSmilesWarning'));
      }
      if (
        !isHelmCompatible(
          Array.from(editor.drawingEntitiesManager.monomers.values()),
          editor.monomersLibrary,
        )
      ) {
        editor.events.error.dispatch(i18n.t('save.helmAliasWarning'));
      }
    }

    try {
      setIsLoading(true);
      if (
        fileFormat === 'fasta' ||
        fileFormat === 'sequence' ||
        fileFormat === 'idt'
      ) {
        const isValid =
          editor.drawingEntitiesManager.validateIfApplicableForFasta();
        if (!isValid) {
          throw new Error(
            'Error during sequence type recognition(RNA, DNA or Peptide)',
          );
        }
      }
      const result = await indigo.convert({
        struct: serializedKet,
        output_format: formatDetector[fileFormat],
      });
      setStruct(result.struct);
    } catch (error) {
      let stringError;
      if (error instanceof Error) {
        stringError = error.message;
      } else {
        stringError = typeof error === 'string' ? error : JSON.stringify(error);
      }
      const errorMessage = i18n.t('save.convertError', { error: stringError });
      dispatch(openErrorModal(errorMessage));
      KetcherLogger.error(errorMessage);
      setCurrentFileFormat('ket');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (value) => {
    setCurrentFileName(value);
  };

  const handleSave = () => {
    let blobPart;
    if (currentFileFormat === 'svg') {
      // Get Ketcher root element offset for SVG positioning
      const ketcherRootRect = editor.ketcherRootElementBoundingClientRect;
      const ketcherRootOffsetX = ketcherRootRect?.x || 0;
      const ketcherRootOffsetY = ketcherRootRect?.y || 0;

      const svgData = getSvgFromDrawnStructures(editor.canvas, 'file', {
        horizontal: ketcherRootOffsetX,
        vertical: ketcherRootOffsetY,
      });
      if (!svgData) {
        onClose();
        return;
      }
      blobPart = svgData;
    } else {
      blobPart = struct;
    }
    const blob = new Blob([blobPart], {
      type: getPropertiesByFormat(currentFileFormat).mime,
    });
    const formatProperties = getPropertiesByFormat(currentFileFormat);
    saveAs(blob, `${currentFileName}${formatProperties.extensions[0]}`);
    onClose();
  };

  const handleCopy = (event) => {
    event.preventDefault();

    try {
      if (isClipboardAPIAvailable()) {
        navigator.clipboard.writeText(struct);
      } else {
        legacyCopy(event.clipboardData, {
          'text/plain': struct,
        });
      }
    } catch (e) {
      KetcherLogger.error('copyAs.js::copyAs', e);
      dispatch(openErrorModal(i18n.t('save.featureNotAvailable')));
    }
  };

  useEffect(() => {
    if (currentFileFormat === 'ket') {
      const ketSerializer = new KetSerializer();
      const serializedKet = ketSerializer.serialize(
        editor.drawingEntitiesManager.micromoleculesHiddenEntities.clone(),
        editor.drawingEntitiesManager,
      );
      setStruct(serializedKet);
    }
  }, [currentFileFormat]);

  const localizedOptions = options.map((option) => ({
    ...option,
    label: String(i18n.t(option.label)),
  }));

  return (
    <StyledModal
      title={i18n.t('save.title')}
      isOpen={isModalOpen}
      onClose={onClose}
      testId="save-structure-dialog"
    >
      <Modal.Content>
        <Form onSubmit={handleSave} id="save">
          <Row style={{ padding: '12px 12px 10px' }}>
            <div>
              <TextInputField
                value={currentFileName}
                id="filename"
                onChange={handleInputChange}
                label={i18n.t('save.fileName')}
                data-testid="filename-input"
              />
            </div>
            <StyledDropdown
              label={i18n.t('save.fileFormat')}
              options={localizedOptions}
              currentSelection={currentFileFormat}
              selectionHandler={handleSelectChange}
              customStylesForExpanded={stylesForExpanded}
              testId="file-format-list"
            />
          </Row>
          {svgData ? (
            <SvgPreview
              dangerouslySetInnerHTML={{ __html: svgData }}
              data-testid="preview-area"
            />
          ) : (
            <PreviewContainer>
              <TextArea testId="preview-area" value={struct} readonly />
              <IconButton
                onClick={handleCopy}
                iconName="copy"
                title={i18n.t('save.copyToClipboard')}
                testId="copy-to-clipboard"
              />
              {isLoading && (
                <Loader>
                  <LoadingCircles />
                </Loader>
              )}
            </PreviewContainer>
          )}
        </Form>
      </Modal.Content>

      <Modal.Footer>
        <ActionButton
          label={i18n.t('dialog.cancel')}
          styleType="secondary"
          clickHandler={onClose}
          data-testid="cancel-button"
        />

        <ActionButton
          label={i18n.t('dialog.save')}
          clickHandler={handleSave}
          disabled={!currentFileName}
          data-testid="save-button"
        />
      </Modal.Footer>
    </StyledModal>
  );
};
