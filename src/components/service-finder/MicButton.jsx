import React, { useRef, useState, useEffect } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';

const MIME_CANDIDATES = ['audio/webm', 'audio/ogg', 'audio/mp4'];

const pickMimeType = () => {
    if (typeof MediaRecorder === 'undefined') return '';
    return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) || '';
};

export default function MicButton({ onTranscribed, onError, disabled, className, iconClassName = 'w-4 h-4' }) {
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const recorderRef = useRef(null);
    const chunksRef = useRef([]);
    const streamRef = useRef(null);
    const timerRef = useRef(null);

    useEffect(() => () => {
        clearTimeout(timerRef.current);
        streamRef.current?.getTracks().forEach((track) => track.stop());
    }, []);

    const transcribe = async (blob) => {
        if (!blob || blob.size < 1000) {
            onError?.('ההקלטה קצרה מדי. נסה שוב.');
            return;
        }
        setIsTranscribing(true);
        onError?.('');
        try {
            const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
            const file = new File([blob], `recording.${ext}`, { type: blob.type || 'audio/webm' });
            const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
            const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri, expires_in: 300 });
            const res = await base44.functions.invoke('transcribeAudio', { audio_url: signed_url });
            const text = (res?.data?.transcript || '').trim();
            if (!text) {
                onError?.('לא הצלחנו להבין את ההקלטה. נסה שוב.');
                return;
            }
            onTranscribed?.(text);
        } catch {
            onError?.('תמלול ההקלטה נכשל. נסה שוב.');
        } finally {
            setIsTranscribing(false);
        }
    };

    const startRecording = async () => {
        onError?.('');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            const mimeType = pickMimeType();
            const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
            chunksRef.current = [];

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) chunksRef.current.push(event.data);
            };
            recorder.onstop = () => {
                const type = recorder.mimeType || mimeType || 'audio/webm';
                const blob = new Blob(chunksRef.current, { type });
                stream.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
                transcribe(blob);
            };

            recorder.start();
            recorderRef.current = recorder;
            setIsRecording(true);
            timerRef.current = setTimeout(() => {
                if (recorder.state === 'recording') recorder.stop();
                setIsRecording(false);
            }, 60000);
        } catch {
            onError?.('לא ניתן לגשת למיקרופון. יש לאשר הרשאת מיקרופון בדפדפן.');
        }
    };

    const toggleRecording = () => {
        if (isTranscribing) return;
        const recorder = recorderRef.current;
        if (isRecording && recorder?.state === 'recording') {
            clearTimeout(timerRef.current);
            recorder.stop();
            setIsRecording(false);
        } else {
            startRecording();
        }
    };

    const isBusy = disabled || isTranscribing;

    return (
        <Button
            type="button"
            variant="ghost"
            onClick={toggleRecording}
            disabled={isBusy}
            title={isRecording ? 'סיים הקלטה' : 'הקלט הודעה'}
            aria-label={isRecording ? 'סיים הקלטה' : 'הקלט הודעה'}
            className={cn(
                'p-0 rounded-lg border transition-colors',
                isRecording
                    ? 'bg-red-50 border-red-300 text-red-600 hover:bg-red-100 animate-pulse'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-teal-600 hover:border-teal-300',
                className
            )}
        >
            {isTranscribing ? (
                <Loader2 className={`animate-spin ${iconClassName}`} />
            ) : isRecording ? (
                <Square className={iconClassName} />
            ) : (
                <Mic className={iconClassName} />
            )}
        </Button>
    );
}