"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

export const STORAGE_KEYS = {
  /** 背模板：闪卡掌握状态 key = `${genre}:${groupIndex}:${itemIndex}` */
  flashKnown: "ewp-flash-known-v1",
  /** 背模板：挖空练习错题 key = `${genre}:${templateId}:${paraIndex}:${lineIndex}` */
  fillWrong: "ewp-fill-wrong-v1",
  /** 套写：已完成的题目 id */
  draftDone: "ewp-draft-done-v1",
  /** 模拟实战：历史记录 */
  mockRecords: "ewp-mock-records-v1",
  /** 循环进度：各阶段打卡时间戳 */
  cycle: "ewp-cycle-v1",
  /** AI 设置：自填的模型服务配置（只留本机，不进仓库） */
  aiProvider: "ewp-ai-provider-v1",
  /** AI 实战：AI 生成的题目缓存 */
  aiTasks: "ewp-ai-tasks-v1",
  /** AI 实战：AI 批改结果缓存 */
  aiGraded: "ewp-ai-graded-v1",
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota / privacy mode errors
  }
}

/** State persisted to localStorage; starts from `initial` and hydrates after mount. */
export function usePersistentState<T>(
  key: string,
  initial: T
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [state, setState] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    const loaded = readStorage<T>(keyRef.current, initial);
    setState(loaded);
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(keyRef.current, state);
  }, [state, hydrated]);

  return [state, setState, hydrated];
}
