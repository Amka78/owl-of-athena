import mdiFontUrl from "@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf?url";

// MaterialCommunityIcons は本来のアイコンフォントで実グリフを描画する。
// グリフマップとフォントは @expo/vector-icons の配布物を直接参照する（このパッケージは
// exports を持たず深部 import が可能）。@expo/vector-icons 本体（JSX in .js + expo-font）を
// そのまま束ねられない stubb 環境のため、テキスト名の代わりに実グリフを出す。
import mdiGlyphMap from "@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json";
import React from "react";

type IconProps = {
    name?: string;
    size?: number;
    color?: string;
    disabled?: boolean;
    onPress?: () => void;
    [key: string]: unknown;
};

const makeIcon = (font: string) => (props: IconProps) => {
    const { name, size = 24, color = "black", onPress, style, ...rest } = props;
    // 生の DOM 要素に style 配列を渡すと react-dom がエラーにするため、React
    // Native 同様に平坦化してオブジェクトで渡す。タグは span を使う（"Text" だと
    // React 19 が未定義タグの警告を出すため）。
    const flattenedStyle = Object.assign(
        {},
        { fontSize: size, color, fontFamily: `${font}-Stub` },
        ...(Array.isArray(style) ? style : [style]).filter(Boolean),
    );
    if (font === "MaterialCommunityIcons") {
        injectMdiFontFace();
        const codePoint =
            name === undefined ? undefined : (mdiGlyphMap as Record<string, number>)[name];
        if (typeof codePoint === "number") {
            return React.createElement(
                "span",
                {
                    style: { ...flattenedStyle, fontFamily: "MaterialCommunityIcons" },
                    onClick: onPress,
                    ...rest,
                },
                String.fromCodePoint(codePoint),
            );
        }
    }
    // グリフが無い名前 / 他のフォントファミリーは従来どおりアイコン名を表示する。
    return React.createElement("span", { style: flattenedStyle, onClick: onPress, ...rest }, name);
};

// フォントの @font-face は初回レンダー時に一度だけ注入する。
// フォントは読み込み後にブラウザが自動で差し替える（font-display: swap）。
let mdiFontInjected = false;
const injectMdiFontFace = (): void => {
    if (mdiFontInjected || typeof document === "undefined") return;
    mdiFontInjected = true;
    try {
        const style = document.createElement("style");
        style.textContent = `@font-face{font-family:"MaterialCommunityIcons";src:url(${mdiFontUrl}) format("truetype");font-display:swap}`;
        document.head.appendChild(style);
    } catch {
        // フォントを配信できない環境ではテキスト名表示にフォールバックする。
        mdiFontInjected = false;
    }
};

const MaterialCommunityIcons = makeIcon("MaterialCommunityIcons");
const MaterialIcons = makeIcon("MaterialIcons");
const Ionicons = makeIcon("Ionicons");
const FontAwesome = makeIcon("FontAwesome");
const FontAwesome5 = makeIcon("FontAwesome5");
const AntDesign = makeIcon("AntDesign");
const Entypo = makeIcon("Entypo");
const EvilIcons = makeIcon("EvilIcons");
const Feather = makeIcon("Feather");
const Foundation = makeIcon("Foundation");
const Octicons = makeIcon("Octicons");
const SimpleLineIcons = makeIcon("SimpleLineIcons");
const Zocial = makeIcon("Zocial");

export {
    AntDesign,
    Entypo,
    EvilIcons,
    Feather,
    FontAwesome,
    FontAwesome5,
    Foundation,
    Ionicons,
    MaterialCommunityIcons,
    MaterialIcons,
    Octicons,
    SimpleLineIcons,
    Zocial,
};
// default export は react-native-paper の MaterialCommunityIcon が
// require("@expo/vector-icons/MaterialCommunityIcons").default をコンポーネントとして
// 使うため、コンポーネント自体を default にする（オブジェクトにすると
// "Element type is invalid ... Check the render method of `DefaultIcon`" で壊れる）。

export default MaterialCommunityIcons;
