/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_PORT?: string;
    readonly VITE_API_URL?: string;
    // thêm các biến khác ở đây
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
