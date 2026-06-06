/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BreakdownItem {
  title: string;       // Sub-section name or keyword
  text?: string;       // Original source segment referenced
  literal: string;     // 字面意思 (Literal meaning)
  insights: string[];  // 深度内涵 (Deeper insights / bullet list)
  subNotes?: string[]; // Optional sub-notes
}

export interface EpicChapter {
  id: number;
  title: string;       // Chapter short title (e.g., "天尊地卑", "刚柔相摩")
  bookChapter: string; // Original book coordinates (e.g., "《系辞上传》第一章 · 天尊地卑")
  originalText: string;
  introduction: string;
  breakdowns: BreakdownItem[];
  summaries: string[]; // 全景总结 / 核心思想
}

/**
 * Trigram interface to allow visual interactive representation of the eight trigrams
 */
export interface Trigram {
  symbol: string;      // ☰
  name: string;        // 乾
  pinyin: string;      // qián
  nature: string;      // 天
  attribute: string;   // 健 (Active/Strong)
  yinYang: 'yang' | 'yin';
  lines: ('yang' | 'yin')[]; // 3 lines from bottom to top (e.g., yang, yang, yang)
  description: string;
}
