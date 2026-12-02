import React from 'react';
import { Colors, Theme } from "../src/constants";
import { Provider } from "react-native-paper";
import { MINIMAL_VIEWPORTS } from "storybook/viewport";

/** @type { import('@storybook/react').Preview } */
export const parameters = {
  actions: { argTypesRegex: "^on[A-Z].*" },
  backgrounds: {
    default: "Aurora",
    values: [
      {
        name: "Aurora",
        value: Colors.navy,
      },
    ],
  },
  controls: {
    matchers: {
      color: /(background|color)$/i,
      date: /Date$/,
    },
  },
  // Pages ストーリーのビューポートプリセット（deviceSize.tsx の DEVICE_SIZES と同値）。
  // 各 Pages story は story レベルの globals.viewport でこのプリセットにロックされる。
  // Mobile は標準プリセットの "mobile1"（Small mobile 320×568）をそのまま使う
  // （Large mobile 414×896 は高さが canvas に収まらず下部が切れるため不採用）。
  viewport: {
    options: {
      ...MINIMAL_VIEWPORTS,
      mobileLandscape: {
        name: "Mobile Landscape 568×320",
        styles: { width: "568px", height: "320px" },
      },
      tablet: { name: "Tablet 768×1024", styles: { width: "768px", height: "1024px" } },
      tabletLandscape: {
        name: "Tablet Landscape 1024×768",
        styles: { width: "1024px", height: "768px" },
      },
      desktop: { name: "Desktop 1280×800", styles: { width: "1280px", height: "800px" } },
    },
  },
};

export const decorators = [
  (Story) =>
    React.createElement(
      Provider,
      { theme: Theme },
      React.createElement(Story),
    ),
];