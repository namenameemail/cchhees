import React, { FC, useCallback, useState } from 'react'
import cn from 'classnames'
import {
    FigureBoardCompareResult,
    formatFigureBoardMismatch,
} from '../../moveDebug/compareFigureBoards'
import { saveMoveDebugLogToProfiling } from '../../moveDebug/moveDebugLogExport'
import { MoveDebugLogEntry } from '../../moveDebug/moveDebugSessionLog'
import styles from './MoveDebugWorkbench.module.css'

export interface MoveDebugLogProps {
    entries: MoveDebugLogEntry[]
    compareResult: FigureBoardCompareResult | null
}

function formatLogDetail(detail: unknown): string | null {
    if (detail === undefined) {
        return null
    }

    try {
        return JSON.stringify(detail, null, 2)
    } catch {
        return String(detail)
    }
}

export const MoveDebugLog: FC<MoveDebugLogProps> = ({ entries, compareResult }) => {
    const [saveStatus, setSaveStatus] = useState<string | null>(null)

    const handleSaveLog = useCallback(async () => {
        const result = await saveMoveDebugLogToProfiling(entries, compareResult)

        if (result.ok) {
            setSaveStatus(result.path ?? 'saved')
        } else {
            setSaveStatus(result.error ?? 'failed')
        }

        window.setTimeout(() => setSaveStatus(null), 2500)
    }, [entries, compareResult])

    return (
        <div className={styles.logSection}>
            <div className={styles.logHeader}>
                <h3 className={styles.logTitle}>Log</h3>
                <button
                    type="button"
                    className={styles.logSaveButton}
                    disabled={entries.length === 0}
                    title="Save indented log to profiling/move_debug_log.log"
                    onClick={() => { void handleSaveLog() }}
                >
                    Save log
                </button>
                {saveStatus && (
                    <span className={styles.logSaveStatus}>{saveStatus}</span>
                )}
            </div>
            <div className={styles.logScroll}>
                {entries.length === 0 && (
                    <p className={styles.logEntry}>No entries yet.</p>
                )}
                {entries.map(entry => {
                    const detail = formatLogDetail(entry.detail)

                    return (
                        <p
                            key={entry.id}
                            className={cn(
                                styles.logEntry,
                                entry.level === 'snapshot' && styles.logEntrySnapshot,
                                entry.level === 'profiler' && styles.logEntryProfiler,
                                entry.level === 'chain' && styles.logEntryChain,
                                entry.level === 'save' && styles.logEntrySave,
                                entry.level === 'compare' && (
                                    entry.message.startsWith('✓')
                                        ? styles.logEntryCompare
                                        : styles.logEntryCompareFail
                                ),
                            )}
                        >
                            [{entry.time}] {entry.message}
                            {detail && (
                                <pre className={styles.logDetail}>{detail}</pre>
                            )}
                        </p>
                    )
                })}
            </div>

            {compareResult && (
                <div className={styles.compareBlock}>
                    {compareResult.match ? (
                        <span className={styles.compareMatch}>✓ Boards match</span>
                    ) : (
                        <>
                            <span className={styles.compareMismatch}>✗ Mismatch</span>
                            <ul className={styles.mismatchList}>
                                {compareResult.mismatches.map(mismatch => (
                                    <li key={`${mismatch.kind}-${mismatch.coord}`} className={styles.mismatchItem}>
                                        {formatFigureBoardMismatch(mismatch)}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>
            )}
        </div>
    )
}
