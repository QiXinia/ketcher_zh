import { Icon, i18n } from 'ketcher-react';
import { StyledContent } from './UnresolvedMonomerPreview.styles';

interface Props {
  testId?: string;
}

const UnresolvedMonomerPreview = ({ testId }: Props) => {
  return (
    <StyledContent data-testid={testId}>
      <Icon name="questionMark" />
      {i18n.t('common.unknownStructure')}
    </StyledContent>
  );
};

export default UnresolvedMonomerPreview;
