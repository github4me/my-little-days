import type { ImageSourcePropType } from "react-native";
import type { SeasonalIconName } from "./seasonalIcon";

// Small previews for the App icon picker and the Today suggestion.
export const APP_ICON_IMAGES: Record<
  SeasonalIconName | "default",
  ImageSourcePropType
> = {
  default: require("../assets/icon.png"),
  AppIconChristmas: require("../assets/seasonal/icon-christmas.png"),
  AppIconNewYear: require("../assets/seasonal/icon-newyear.png"),
  AppIconLunar: require("../assets/seasonal/icon-lunar.png"),
};
