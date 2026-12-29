import { useMessages } from '../../i18n/messages';
import { Choice } from './Choice';
import { useViewState } from './useViewState';

export function OperationSwitch() {
  const text = useMessages().map;
  const { operation, set } = useViewState();
  return (
    <Choice
      label={text.operationLabel}
      value={operation}
      options={[
        ['rent', text.rentShort],
        ['sale', text.saleShort],
      ]}
      onChange={(value) => {
        set('operation', value);
      }}
    />
  );
}
