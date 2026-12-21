"use client";

import { Button, Dropdown, Input, Modal, Space, Table, Tag, Timeline, Tooltip } from "antd";
import type { MenuProps } from "antd";
import { useState } from "react";
import type { CmsFieldDiff } from "@/lib/cms/diff";
import type { CmsActor, CmsDocumentDetail } from "@/lib/cms/types";
import styles from "../cms.module.css";
import {
  CheckIcon,
  ClockIcon,
  DiffIcon,
  HistoryIcon,
  MoreIcon,
} from "./cms-icons";

interface WorkflowBarProps {
  doc: CmsDocumentDetail;
  actor: CmsActor;
  diff: CmsFieldDiff[];
  dirty: boolean;
  busy: boolean;
  lastPurgeNote?: string | null;
  onSaveDraft: () => Promise<CmsDocumentDetail | null | void>;
  onDiscardDraft: () => Promise<unknown>;
  onListingChange?: (listed: boolean) => Promise<unknown>;
  onSubmitReview: (freshDoc?: CmsDocumentDetail) => Promise<unknown>;
  onPublish: (directFromDraft?: boolean, freshDoc?: CmsDocumentDetail) => Promise<unknown>;
  onSchedule?: (scheduledAt: string | null) => Promise<unknown>;
  onReject: (reason: string) => Promise<unknown>;
  onRollback: (revisionId: string) => Promise<unknown>;
}

/**
 * Quiet single-line publishing bar:
 * - Left: 1 status dot + plain human state
 * - Right: Icon-only secondary tools + at most 1 secondary & 1 primary action
 * - Clicking "发布上线" while edits are unsaved automatically saves + publishes in 1 click.
 */
export function WorkflowBar({
  doc,
  actor,
  diff,
  dirty,
  busy,
  lastPurgeNote,
  onSaveDraft,
  onDiscardDraft,
  onListingChange,
  onSubmitReview,
  onPublish,
  onSchedule,
  onReject,
  onRollback,
}: WorkflowBarProps) {
  const [diffOpen, setDiffOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleInput, setScheduleInput] = useState("");

  const isPublisher = actor.role === "publisher";
  const isPendingReview = Boolean(doc.submitted);
  const hasDraft = Boolean(doc.draft);

  const statusInfo = isPendingReview
    ? { dot: styles.statusDotWarn, text: "审核中（编辑已锁定）" }
    : dirty
      ? { dot: styles.statusDotWarn, text: "有未保存修改" }
      : hasDraft
        ? { dot: styles.statusDotBlue, text: "草稿已保存，尚未发布" }
        : { dot: styles.statusDotOk, text: lastPurgeNote || "与线上一致" };

  async function handleOneClickPublish() {
    if (isPendingReview) {
      await onPublish(false);
      return;
    }
    if (dirty) {
      const saved = await onSaveDraft();
      if (saved) {
        await onPublish(true, saved);
      }
      return;
    }
    if (hasDraft) {
      await onPublish(true);
    }
  }

  async function handleOneClickSubmit() {
    if (dirty) {
      const saved = await onSaveDraft();
      if (saved) await onSubmitReview(saved);
      return;
    }
    await onSubmitReview();
  }

  const moreItems: MenuProps["items"] = [];
  if (isPublisher && onListingChange && doc.published && !doc.archived) {
    moreItems.push({
      key: "listing",
      label: doc.listed ? "下架当前页面" : "重新上架已发布版本",
      disabled: busy || dirty,
      danger: doc.listed,
      onClick: () => void onListingChange(!doc.listed),
    });
  }
  if (hasDraft && !isPendingReview) {
    moreItems.push({
      key: "submit",
      label: "提交审核队列",
      onClick: () => void handleOneClickSubmit(),
    });
    moreItems.push({
      key: "discard",
      label: "放弃草稿并恢复线上版本",
      danger: true,
      onClick: () => void onDiscardDraft(),
    });
  }
  if (isPendingReview && isPublisher) {
    moreItems.push({
      key: "reject",
      label: "驳回并退回草稿",
      danger: true,
      onClick: () => setRejectOpen(true),
    });
  }
  if ((hasDraft || isPendingReview) && isPublisher && onSchedule) {
    moreItems.push({
      key: "schedule",
      label: doc.scheduledAt ? "修改定时上线时间" : "设置定时上线",
      onClick: () => {
        const defaultIso = new Date(Date.now() + 3600_000)
          .toISOString()
          .slice(0, 16);
        setScheduleInput(
          doc.scheduledAt
            ? new Date(doc.scheduledAt).toISOString().slice(0, 16)
            : defaultIso,
        );
        setScheduleOpen(true);
      },
    });
  }

  return (
    <>
      <div className={styles.workflowBar}>
        <div className={styles.workflowStatus}>
          <span className={`${styles.statusDot} ${statusInfo.dot}`} />
          <span>{doc.published && !doc.listed ? "已下架" : statusInfo.text}</span>
          {doc.scheduledAt && (
            <Tooltip
              title={`已计划于 ${new Date(doc.scheduledAt).toLocaleString("zh-CN")} 自动上线`}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 12,
                  color: "#0062ff",
                  marginLeft: 4,
                }}
              >
                <ClockIcon size={13} />
                定时
              </span>
            </Tooltip>
          )}
        </div>

        <div className={styles.workflowTools}>
          <Tooltip title={diff.length > 0 ? `查看 ${diff.length} 处改动对比` : "暂无与线上的差异"}>
            <button
              type="button"
              className={styles.iconGhostBtn}
              disabled={diff.length === 0}
              onClick={() => setDiffOpen(true)}
              aria-label="改动对比"
            >
              <DiffIcon size={16} />
              {diff.length > 0 && <span className={styles.iconBadge}>{diff.length}</span>}
            </button>
          </Tooltip>

          <Tooltip title="版本历史与回滚">
            <button
              type="button"
              className={styles.iconGhostBtn}
              onClick={() => setHistoryOpen(true)}
              aria-label="版本历史"
            >
              <HistoryIcon size={16} />
            </button>
          </Tooltip>

          {moreItems.length > 0 && (
            <Dropdown menu={{ items: moreItems }} trigger={["click"]} placement="bottomRight">
              <button
                type="button"
                className={styles.iconGhostBtn}
                aria-label="更多发布操作"
              >
                <MoreIcon size={16} />
              </button>
            </Dropdown>
          )}

          {!isPendingReview && dirty && (
            <Button size="small" loading={busy} onClick={() => void onSaveDraft()}>
              暂存草稿
            </Button>
          )}

          {isPublisher ? (
            (dirty || hasDraft || isPendingReview) && (
              <Button
                size="small"
                type="primary"
                loading={busy}
                onClick={() => void handleOneClickPublish()}
                icon={<CheckIcon size={14} />}
              >
                {isPendingReview ? "批准并发布" : "发布上线"}
              </Button>
            )
          ) : !isPendingReview && (dirty || hasDraft) ? (
            <Button
              size="small"
              type="primary"
              loading={busy}
              onClick={() => void handleOneClickSubmit()}
            >
              提交审核
            </Button>
          ) : null}
        </div>
      </div>

      {/* Field-level Diff Modal */}
      <Modal
        open={diffOpen}
        onCancel={() => setDiffOpen(false)}
        title={`改动对比（${diff.length} 处）`}
        width={820}
        footer={[
          <Button key="close" onClick={() => setDiffOpen(false)}>
            关闭
          </Button>,
        ]}
      >
        <Table
          size="small"
          pagination={false}
          rowKey="path"
          dataSource={diff}
          columns={[
            {
              title: "位置",
              dataIndex: "path",
              width: "26%",
              render: (v: string) => (
                <code style={{ fontSize: 12, color: "#5b6472" }}>{v}</code>
              ),
            },
            {
              title: "变动",
              dataIndex: "change",
              width: "10%",
              render: (c: CmsFieldDiff["change"]) => (
                <Tag color={c === "added" ? "green" : c === "removed" ? "red" : "blue"}>
                  {c === "added" ? "新增" : c === "removed" ? "删除" : "修改"}
                </Tag>
              ),
            },
            {
              title: "线上原内容",
              dataIndex: "before",
              width: "32%",
              render: (v: string) => (
                <span style={{ color: "#5b6472", wordBreak: "break-word" }}>{v}</span>
              ),
            },
            {
              title: "新内容",
              dataIndex: "after",
              width: "32%",
              render: (v: string) => (
                <span style={{ color: "#111827", fontWeight: 500, wordBreak: "break-word" }}>
                  {v}
                </span>
              ),
            },
          ]}
        />
      </Modal>

      {/* Immutable Revision History & One-Click Rollback Modal */}
      <Modal
        open={historyOpen}
        onCancel={() => setHistoryOpen(false)}
        title="历史版本与一键恢复"
        width={740}
        footer={[
          <Button key="close" onClick={() => setHistoryOpen(false)}>
            关闭
          </Button>,
        ]}
      >
        <Space orientation="vertical" style={{ width: "100%" }} size={20}>
          <Table
            size="small"
            pagination={{ pageSize: 8 }}
            rowKey="id"
            dataSource={doc.history}
            columns={[
              {
                title: "状态",
                dataIndex: "id",
                width: 110,
                render: (id: string) => (
                  <Space size={4}>
                    {doc.published?.id === id ? (
                      <Tag color="green">当前线上</Tag>
                    ) : doc.draft?.id === id ? (
                      <Tag color="blue">草稿</Tag>
                    ) : doc.submitted?.id === id ? (
                      <Tag color="gold">审核中</Tag>
                    ) : (
                      <span style={{ fontSize: 12, color: "#8590a2" }}>历史</span>
                    )}
                  </Space>
                ),
              },
              {
                title: "修改说明",
                dataIndex: "note",
                render: (n: string | null) => n || "内容更新",
              },
              {
                title: "时间",
                dataIndex: "createdAt",
                width: 165,
                render: (t: string) =>
                  t ? new Date(t).toLocaleString("zh-CN") : "—",
              },
              {
                title: "操作",
                key: "op",
                width: 100,
                render: (_: unknown, row: { id: string }) =>
                  isPublisher && doc.published?.id !== row.id ? (
                    <Button
                      size="small"
                      loading={busy}
                      onClick={async () => {
                        await onRollback(row.id);
                        setHistoryOpen(false);
                      }}
                    >
                      恢复此版
                    </Button>
                  ) : null,
              },
            ]}
          />

          {doc.events.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, marginBottom: 10, fontSize: 13, color: "#5b6472" }}>
                操作记录
              </div>
              <Timeline
                items={doc.events.slice(0, 6).map((ev) => ({
                  color:
                    ev.action === "publish"
                      ? "green"
                      : ev.action === "reject"
                        ? "red"
                        : ev.action === "rollback"
                          ? "orange"
                          : "blue",
                  content: (
                    <span style={{ fontSize: 12.5, color: "#5b6472" }}>
                      <strong style={{ color: "#111827" }}>{ev.action}</strong> ·{" "}
                      {new Date(ev.createdAt).toLocaleString("zh-CN")}
                      {ev.reason ? ` — ${ev.reason}` : ""}
                    </span>
                  ),
                }))}
              />
            </div>
          )}
        </Space>
      </Modal>

      {/* Scheduled Publish Modal */}
      {onSchedule && (
        <Modal
          open={scheduleOpen}
          onCancel={() => setScheduleOpen(false)}
          title="定时上线"
          footer={[
            doc.scheduledAt ? (
              <Button
                key="clear"
                danger
                loading={busy}
                onClick={async () => {
                  await onSchedule(null);
                  setScheduleOpen(false);
                }}
              >
                取消定时
              </Button>
            ) : null,
            <Button key="cancel" onClick={() => setScheduleOpen(false)}>
              取消
            </Button>,
            <Button
              key="ok"
              type="primary"
              loading={busy}
              disabled={!scheduleInput}
              onClick={async () => {
                await onSchedule(new Date(scheduleInput).toISOString());
                setScheduleOpen(false);
              }}
            >
              确定
            </Button>,
          ]}
        >
          <p style={{ fontSize: 13.5, color: "#5b6472", marginTop: 0 }}>
            选择自动上线时间，到点后系统会自动发布并刷新网站缓存。
          </p>
          <input
            type="datetime-local"
            value={scheduleInput}
            onChange={(e) => setScheduleInput(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px",
              borderRadius: 10,
              border: "1px solid #e4e7ec",
              fontSize: 14,
            }}
          />
        </Modal>
      )}

      {/* Reject Reason Modal */}
      <Modal
        open={rejectOpen}
        onCancel={() => setRejectOpen(false)}
        title="驳回修改"
        okText="确认驳回"
        okButtonProps={{ danger: true, loading: busy, disabled: !rejectReason.trim() }}
        onOk={async () => {
          await onReject(rejectReason.trim());
          setRejectReason("");
          setRejectOpen(false);
        }}
      >
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="填写需要调整的内容..."
        />
      </Modal>
    </>
  );
}
