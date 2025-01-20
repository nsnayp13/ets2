import { DxDataGridTypes } from 'devextreme-angular/ui/data-grid';

export interface IEditorPreparing {
  parentType: string;
  dataField: string;
  editorOptions: {
    disabled: boolean;
  };
  row: row;
}

interface row {
  data: {
    StateID: number
  };
}

export interface ISavingEventExt extends Event {
  detail: DxDataGridTypes.SavingEvent
  cancel: boolean,
  promise: Promise<void>
}

