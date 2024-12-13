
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
