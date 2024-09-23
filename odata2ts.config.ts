import {ConfigFileOptions, Modes} from "@odata2ts/odata2ts";

const config = {
  mode: Modes.models,
  skipEditableModels: false,
  skipIdModels: false,
  skipOperations: false,
  services: {
    trippin: {
      source: "odata.xml",
      output: "odata",
      filter: {
        include: ["Catalog_Контрагенты"]
      }
    }
  }
}
export default config;
