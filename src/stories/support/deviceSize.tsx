//#region Import Modules

import type React from "react";
import { type ComponentType, useLayoutEffect, useRef, useState } from "react";
import { View } from "react-native";

import { Dimens, Message } from "../../constants";
import type { Dimensions } from "../../hooks/useWindowDimensions";
import { Container } from "../Container";
import { type ChromeState, DEFAULT_CHROME, setChrome, useChrome } from "./chrome";
import { resetHeaderOptions, setHeaderOptions } from "./header";
import { getPageChrome } from "./pageChrome";
import { staticPageHeaderTitles } from "./pageHeaders";
import { StoryDrawerPanel, StoryDrawerRail } from "./StoryDrawer";
import { StoryDrawerHeader } from "./StoryDrawerHeader";
import { StoryHeader } from "./StoryHeader";
import { StorySafeArea } from "./StorySafeArea";
import { StoryStatusBar } from "./StoryStatusBar";
import { StoryTabBar } from "./StoryTabBar";
//#endregion

//#region Types
export type DeviceKey = "mobile" | "mobileLandscape" | "tablet" | "tabletLandscape" | "desktop";
//#endregion

//#region Dimensions
// ページ story が 3 端末サイズで描画するための共有ディメンション。
// フラグはアプリ本体の useWindowDimensions と同じ式（Dimens 定数基準）で計算する。
// タブレット縦（768×1024）は isHorizontal でないため isDesktop=false（モバイル扱い）。
const makeDimens = (width: number, height: number): Dimensions => ({
    fontScale: 1,
    scale: 1,
    width,
    height,
    isDesktop:
        height >= Dimens.inner_screen_max_height &&
        width >= Dimens.inner_screen_max_width &&
        width >= height,
    isSmallHeight: height <= Dimens.small_height,
    isLargeWidth: width > Dimens.button_max_width * 2,
    isVertical: width < height,
    isHorizontal: width >= height,
});

export const DEVICE_SIZES: Record<DeviceKey, Dimensions> = {
    // Mobile は Storybook 標準プリセットの Small mobile（320×568）と同じサイズ。
    // SB の viewport は iframe 高を canvas 高でクランプするため、縦長すぎる
    // 800px 台は画面下部が切れる（2026-12-02 実測）。
    mobile: makeDimens(320, 568),
    mobileLandscape: makeDimens(568, 320),
    tablet: makeDimens(768, 1024),
    tabletLandscape: makeDimens(1024, 768),
    desktop: makeDimens(1280, 800),
};
//#endregion

//#region Store
// vi.mock のファクトリはホイストされるため、この store は story の render 内で更新し、
// モックされたフックがレンダー時に読み出す。
let current: Dimensions = DEVICE_SIZES.mobile;

export const getDimens = (): Dimensions => current;

export const setDeviceSize = (key: DeviceKey): void => {
    current = DEVICE_SIZES[key];
};
//#endregion

//#region Helpers
// useConvertibleHeader のモック。本物は useLayoutEffect 内で
// navigation.setOptions({ headerTitle, headerShown }) を呼ぶため、同じタイミングで
// 共有ストアへ書き込む（StoryHeader がヘッダーを描画する）。
export const mockUseConvertibleHeader = (
    titleKey?: string,
    isDesktop?: boolean,
    isSmallHeight?: boolean,
): void => {
    useLayoutEffect(() => {
        setHeaderOptions({
            headerTitle: titleKey === undefined ? undefined : Message.get(titleKey),
            headerShown: !isDesktop && !isSmallHeight,
        });
    }, [isDesktop, isSmallHeight, titleKey]);
};

// "../../hooks" バレル全体のモックに使う。ページ固有フックは pageHooks で上書きする。
export const hooksMock = (pageHooks: Record<string, unknown> = {}): Record<string, unknown> => ({
    useLocale: () => undefined,
    useConvertibleHeader: mockUseConvertibleHeader,
    useScreenDimensions: getDimens,
    useWindowDimensions: getDimens,
    ...pageHooks,
});

// 端末サイズを設定し、実寸のフレーム（stories/Container）に載せて描画する。
// Desktop バリアントでは引数にアプリが実際に表示する画面（DesktopScreen 系）を渡す。
// ヘッダーストアは（キー・画面が同じ）再レンダーで消さず、ストーリー切替時のみ
// リセットする（ページ側の useLayoutEffect がヘッダーを再設定するのは依存が
// 変わった時だけのため）。
let lastKey: DeviceKey | undefined;
let lastScreen: ComponentType | undefined;

// renderAt の第 3 引数デフォルト。安定参照にしないと useLayoutEffect の依存配列が
// 毎レンダー変わってしまう。
const NO_CHROME_OVERRIDE: Partial<ChromeState> = {};

//#region ScaleFitter
// ストーリー全体を iframe（canvas）サイズに収まるよう縮小する。
// SB10 の viewport は iframe の高さを canvas 高でクランプするため、プリセット高
// （568/1024/800 等）が canvas より大きいと iframe 内にスクロールが出る
// （2026-12-02 実測: 1500×950 のウィンドウで canvas 可視 ~528px）。ここでドキュメントの
// 自然サイズ（scrollWidth/Height ÷ 現在スケール）とウィンドウの比から
// scale = min(1, w/実幅, h/実高) を計算し、レイアウトボックスごと縮小して
// スクロールバーの発生をなくす。アプリの dimens はデバイスサイズのままなので、
// レイアウト自体は実機基準で変わらない（見た目だけ縮小）。
const StoryScaleFitter: React.FunctionComponent<{
    deviceWidth: number;
    deviceHeight: number;
    children: React.ReactNode;
}> = ({
    deviceWidth,
    deviceHeight,
    children,
}: {
    deviceWidth: number;
    deviceHeight: number;
    children: React.ReactNode;
}) => {
    // 最初は full size（スケール 1）で子を描画し、マウント後にドキュメント実サイズを
    // 測って縮小する（box を null にして子を描画しないと、測る対象が存在せず
    // スケールが効かないため、子は常に描画して 2 フェーズにする）。
    const [box, setBox] = useState<{ scale: number; width: number; height: number }>({
        scale: 1,
        width: deviceWidth,
        height: deviceHeight,
    });
    // resize 時の正規化（scrollWidth は前フレームのスケールを反映するため）に使う。
    const scaleRef = useRef(1);
    useLayoutEffect(() => {
        const measure = (): void => {
            const innerW = window.innerWidth;
            const innerH = window.innerHeight;
            const scrollW = Math.max(
                document.documentElement.scrollWidth,
                document.body.scrollWidth,
            );
            const scrollH = Math.max(
                document.documentElement.scrollHeight,
                document.body.scrollHeight,
            );
            if (scrollW <= 0 || scrollH <= 0) return;
            const naturalW = scrollW / scaleRef.current;
            const naturalH = scrollH / scaleRef.current;
            const scale = Math.min(1, innerW / naturalW, innerH / naturalH);
            if (scale === scaleRef.current) return;
            scaleRef.current = scale;
            setBox({
                scale,
                width: Math.max(1, naturalW * scale),
                height: Math.max(1, naturalH * scale),
            });
        };
        measure();
        window.addEventListener("resize", measure);
        return () => {
            window.removeEventListener("resize", measure);
        };
    }, []);
    return (
        <View
            style={{
                height: box.height,
                width: box.width,
                transform: [{ scale: box.scale }],
                transformOrigin: "top left",
            }}
        >
            {children}
        </View>
    );
};
//#endregion

export const renderAt =
    (
        key: DeviceKey,
        Screen: ComponentType,
        chromeOverride: Partial<ChromeState> = NO_CHROME_OVERRIDE,
    ): (() => React.JSX.Element) =>
    () => {
        setDeviceSize(key);
        const dimens = getDimens();
        if (lastScreen !== Screen || lastKey !== key) {
            lastScreen = Screen;
            lastKey = key;
            // 前のストーリーのヘッダーが残らないよう、切替時のみリセットする。
            // ヘッダーはページ側の useLayoutEffect（子）が書き込むため、レンダー中
            // にリセットしておく（親の effect だと子の書き込みを消してしまう）。
            resetHeaderOptions();
        }
        // クロームはレンダー中に書き込まない。storybook のテストランナーは
        // モジュール状態を保ったままストーリーを連続実行するため、レンダー中の
        // ストア書き込みは前ストーリーの購読（useChrome）が残っている間に発火し、
        // 再帰描画で固まる（2026-11-30 実測）。layout effect はコミット後に走るため、
        // 古い購読が外れた後の安全なタイミングで書ける。
        // biome-ignore lint/correctness/useExhaustiveDependencies: 同じ Screen を別サイズで
        // 描画するとき（Mobile→Tablet）に effect を再実行する必要があるため key が必須。
        useLayoutEffect(() => {
            const setup = getPageChrome(Screen.name ?? "");
            setChrome({
                ...DEFAULT_CHROME,
                family: setup.family,
                section: setup.section,
                // 実アプリ同様、admin セクションの画面ではドロワーに Admin 項目を出す。
                role: setup.section === "admin" ? "admin" : "user",
                // desktop（PC とタブレット横）はドロワーがパーマネントで開いている。
                // タブレット縦（768×1024）は isDesktop=false のため閉じたまま（モバイル扱い）。
                drawerOpen: dimens.isDesktop && setup.family === "main",
                ...chromeOverride,
            });
        }, [chromeOverride, dimens, key, Screen]);
        const staticTitle = staticPageHeaderTitles[Screen.name ?? ""];
        if (staticTitle !== undefined) {
            // ナビゲータの静的 options（Setting/Admin/Profile/Session 系）由来のページ。
            // useConvertibleHeader と同じ条件（mobile かつ small height でない）で出す。
            setHeaderOptions({
                headerTitle: staticTitle,
                headerShown: !dimens.isDesktop && !dimens.isSmallHeight,
            });
        }
        return (
            <StoryScaleFitter deviceWidth={dimens.width} deviceHeight={dimens.height}>
                <Container dimens={dimens}>
                    <StorySafeArea device={key}>
                        <ChromeLayout Screen={Screen} dimens={dimens} />
                    </StorySafeArea>
                </Container>
            </StoryScaleFitter>
        );
    };
//#endregion

//#region Layout
// 実アプリのクローム（ドロワー / ボトムバー / ステータスバー / ヘッダー）をページの
// 周囲に合成する。family ごとに実機と同様の構成にする:
//   - main: desktop（PC とタブレット横）はパネル + ドロワーヘッダー、mobile（タブレット
//     縦含む）はドロワーレール（開時のみ）+ スタックヘッダー。ボトムバーは isVertical、
//     ステータスバーは !isDesktop のときのみ。
//   - unauth: スタックヘッダーのみ（ドロワー / ボトムバーなし）。
//   - app: 画面自身がクロームを内包するため何も足さない。
const ChromeLayout: React.FunctionComponent<{
    Screen: ComponentType;
    dimens: Dimensions;
}> = ({ Screen, dimens }: { Screen: ComponentType; dimens: Dimensions }) => {
    const chrome = useChrome();
    const isMain = chrome.family === "main";
    const isDesktop = dimens.isDesktop;
    // app（MainScreen）はクロームを自身で内包するため合成しない。
    if (chrome.family === "app") return <Screen />;
    return (
        <View style={{ flex: 1 }}>
            <View
                style={{
                    flex: 1,
                    flexDirection: isMain && isDesktop ? "row" : "column",
                }}
            >
                {isMain && isDesktop && <StoryDrawerPanel />}
                {isMain && !isDesktop && <StoryDrawerRail />}
                <View style={{ flex: 1 }}>
                    {isMain && isDesktop ? <StoryDrawerHeader /> : <StoryHeader />}
                    <Screen />
                </View>
            </View>
            {isMain && dimens.isVertical && <StoryTabBar />}
            {isMain && !isDesktop && <StoryStatusBar />}
        </View>
    );
};
//#endregion
