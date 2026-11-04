import React, { useState } from 'react';
import { Loader2, CheckCircle2, XCircle, ChevronDown, ChevronUp, Wrench } from 'lucide-react';

const RUNNING_STATUSES = ['pending', 'running', 'in_progress'];
const FAILED_STATUSES = ['failed', 'error'];

function parseValue(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'object') return raw;
    try {
        return JSON.parse(raw);
    } catch {
        return raw;
    }
}

function prettify(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string') return value;
    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return String(value);
    }
}

export default function ToolCallDisplay({ toolCall }) {
    const [expanded, setExpanded] = useState(false);
    const projection = toolCall?.display_projection || {};
    const isRunning = RUNNING_STATUSES.includes(toolCall?.status);
    const results = parseValue(toolCall?.results);
    const isFailed = FAILED_STATUSES.includes(toolCall?.status) ||
        results?.success === false ||
        /error|failed/i.test(typeof results === 'string' ? results : '');
    const hideDetails = projection.hide_details && projection.details_redacted;

    const formattedName = String(toolCall?.name || 'פעולה').replace(/_/g, ' ');
    const stateLabel = isRunning
        ? (projection.active_label || 'מבצע פעולה...')
        : isFailed
            ? (projection.error_label || 'הפעולה נכשלה')
            : (projection.label || 'הפעולה הושלמה');
    const title = hideDetails ? stateLabel : formattedName;

    const Icon = isRunning ? Loader2 : isFailed ? XCircle : CheckCircle2;

    return (
        <div className="mt-2 text-xs">
            <button
                type="button"
                onClick={() => !hideDetails && setExpanded((prev) => !prev)}
                className={`flex items-center gap-1.5 ${hideDetails ? 'cursor-default' : 'hover:text-slate-700'} text-slate-500`}
            >
                <Wrench className="w-3 h-3" />
                <span className="font-medium">{title}</span>
                <Icon className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin text-teal-600' : isFailed ? 'text-red-500' : 'text-emerald-600'}`} />
                {!hideDetails && (expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
            </button>

            {expanded && !hideDetails && (
                <div className="mt-1.5 rounded-lg bg-slate-50 border border-slate-200 p-2 space-y-1.5">
                    {toolCall?.arguments_string && (
                        <div>
                            <p className="font-semibold text-slate-600 mb-0.5">פרמטרים:</p>
                            <pre className="whitespace-pre-wrap break-words text-[11px] text-slate-600 max-h-32 overflow-y-auto">
                                {prettify(parseValue(toolCall.arguments_string))}
                            </pre>
                        </div>
                    )}
                    {toolCall?.results !== null && toolCall?.results !== undefined && (
                        <div>
                            <p className="font-semibold text-slate-600 mb-0.5">תוצאה:</p>
                            <pre className="whitespace-pre-wrap break-words text-[11px] text-slate-600 max-h-40 overflow-y-auto">
                                {prettify(results)}
                            </pre>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}