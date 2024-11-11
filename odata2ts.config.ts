import {ConfigFileOptions, Modes} from "@odata2ts/odata2ts";
import {EmitModes} from "@odata2ts/odata2ts/lib/OptionModel";

const config = {
  mode: Modes.models,
  skipComments: true,
  skipEditableModels: true,
  skipIdModels: true,
  skipOperations: true,
  enablePrimitivePropertyServices: true,
  editMode: EmitModes.ts,
  services: {
    trippin: {
      source: "odata.xml",
      output: "odata",

    }
  }
}


export default config;
