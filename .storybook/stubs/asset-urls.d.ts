// vite のアセット import（?url サフィックス）の型定義。
// stub（vector-icons.tsx）が MaterialCommunityIcons のフォントを URL として参照するために必要。
declare module "*.ttf?url" {
    const url: string;
    export default url;
}
