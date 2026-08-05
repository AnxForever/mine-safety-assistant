"use client";

import styles from "./page-shell.module.scss";
import { useLocation, useNavigate } from "react-router-dom";
import ReturnIcon from "../icons/return.svg";
import clsx from "clsx";
import React from "react";

export interface QuickLink {
  path: string;
  label: string;
  icon?: React.ReactNode;
}

/** 平台模块快捷导航（每个业务页面都带，当前页高亮） */
export const PLATFORM_LINKS: QuickLink[] = [
  { path: "/chat", label: "问AI" },
  { path: "/knowledge", label: "查风险" },
  { path: "/hazard", label: "记隐患" },
  { path: "/exam", label: "考一考" },
  { path: "/meeting", label: "班前会" },
  { path: "/dashboard", label: "看数据" },
];

/**
 * 业务页面公共壳：返回 + 标题 + 右上操作区 + 模块快捷导航 + 内容区
 * 各业务模块页面统一使用，保证入口一致、互相可跳转
 */
export function PageShell(props: {
  title: string;
  subtitle?: string;
  extra?: React.ReactNode;
  quickLinks?: QuickLink[];
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className={styles["page-shell"]}>
      <div className={styles.header}>
        <button
          className={styles["back-btn"]}
          onClick={() => navigate("/")}
          title="返回聊天"
        >
          <ReturnIcon />
        </button>
        <div className={styles["header-title"]}>
          <h1>{props.title}</h1>
          {props.subtitle && <p>{props.subtitle}</p>}
        </div>
        {props.extra && (
          <div className={styles["header-extra"]}>{props.extra}</div>
        )}
      </div>

      {props.quickLinks && props.quickLinks.length > 0 && (
        <div className={styles["quick-links"]}>
          {props.quickLinks.map((link) => (
            <button
              key={link.path}
              className={clsx(
                styles["quick-link"],
                location.pathname === link.path && styles["quick-link-active"],
              )}
              onClick={() => navigate(link.path)}
            >
              {link.label}
            </button>
          ))}
        </div>
      )}

      <div className={styles.body}>{props.children}</div>
    </div>
  );
}
