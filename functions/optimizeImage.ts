import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // אימות משתמש
        const user = await base44.auth.me();
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // קבלת הקובץ מה-request
        const formData = await req.formData();
        const file = formData.get('file');
        
        if (!file) {
            return Response.json({ error: 'No file provided' }, { status: 400 });
        }

        // המרת הקובץ ל-ArrayBuffer
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        
        // פענוח התמונה
        let image = await Image.decode(uint8Array);
        
        // שמירת היחס המקורי
        const originalWidth = image.width;
        const originalHeight = image.height;
        
        // קביעת מקסימום רוחב/גובה (פשרה בין איכות לגודל קובץ)
        const MAX_DIMENSION = 1920; // רזולוציה גבוהה אך לא מוגזמת
        
        // שינוי גודל אם צריך (רק אם התמונה גדולה מדי)
        if (originalWidth > MAX_DIMENSION || originalHeight > MAX_DIMENSION) {
            if (originalWidth > originalHeight) {
                // רוחב גדול יותר
                const newWidth = MAX_DIMENSION;
                const newHeight = Math.round((originalHeight * MAX_DIMENSION) / originalWidth);
                image = image.resize(newWidth, newHeight);
            } else {
                // גובה גדול יותר
                const newHeight = MAX_DIMENSION;
                const newWidth = Math.round((originalWidth * MAX_DIMENSION) / originalHeight);
                image = image.resize(newWidth, newHeight);
            }
        }
        
        // המרה ל-JPEG עם דחיסה איכותית (90% - כמעט ללא הפסד איכות ניכר)
        const encodedImage = await image.encodeJPEG(90);
        
        // יצירת Blob מהתמונה המעובדת
        const blob = new Blob([encodedImage], { type: 'image/jpeg' });
        
        // יצירת File object חדש
        const optimizedFileName = file.name.replace(/\.[^.]+$/, '.jpg');
        const optimizedFile = new File([blob], optimizedFileName, { type: 'image/jpeg' });
        
        // העלאת התמונה המעובדת באמצעות UploadFile
        const uploadResult = await base44.integrations.Core.UploadFile({ 
            file: optimizedFile 
        });
        
        return Response.json({
            file_url: uploadResult.file_url,
            original_size: arrayBuffer.byteLength,
            optimized_size: blob.size,
            compression_ratio: ((1 - blob.size / arrayBuffer.byteLength) * 100).toFixed(1) + '%'
        });
        
    } catch (error) {
        console.error('Image optimization error:', error);
        return Response.json({ 
            error: 'Failed to optimize image', 
            details: error.message 
        }, { status: 500 });
    }
});