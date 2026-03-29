// NFR: パフォーマンス — nanoidは高速かつURL安全
// NFR: 信頼性 — カスタムアルファベットで紛らわしい文字を排除

import { customAlphabet } from "nanoid";

// URL安全なアルファベット（紛らわしい文字 0/O, 1/l/I を除外）
const alphabet = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 7;

export const generateCode = customAlphabet(alphabet, CODE_LENGTH);
