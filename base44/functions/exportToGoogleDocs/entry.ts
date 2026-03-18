import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Verify admin user
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Get Google Docs access token
        const accessToken = await base44.asServiceRole.connectors.getAccessToken('googledocs');

        // Create a new Google Doc
        const createResponse = await fetch('https://docs.googleapis.com/v1/documents', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: 'טופס רישום עסק - פרסום המונים'
            })
        });

        if (!createResponse.ok) {
            const error = await createResponse.text();
            throw new Error(`Failed to create document: ${error}`);
        }

        const doc = await createResponse.json();
        const documentId = doc.documentId;

        // Prepare content for the document
        const requests = [
            // Header with logo placeholder
            {
                insertText: {
                    location: { index: 1 },
                    text: '🚀 פרסום המונים\nלעסקים חרדיים - מפרסמים ומתפרסמים\n\n'
                }
            },
            // Explanation box
            {
                insertText: {
                    location: { index: 1 },
                    text: 'מה זה "פרסום המונים"?\n\nפרסום המונים הוא אתר ייחודי לפרסום עסקים למגזר החרדי.\n\n✅ כל עסק מפרסם עסק אחר - שולח מייל פרסומי ל-7 אנשים\n✅ מקבל בתמורה חשיפה - העסק שלך מתפרסם באתר למשך חודש\n✅ בונים מוניטין - לקוחות ממליצים ומשתפים המלצות\n\n'
                }
            },
            // Title
            {
                insertText: {
                    location: { index: 1 },
                    text: 'טופס רישום עסק - שלב 1\n\n'
                }
            },
            // Section 1: Owner Email
            {
                insertText: {
                    location: { index: 1 },
                    text: 'מייל בעל העסק *\n_________________________________\n\n'
                }
            },
            // Section 2: Basic Details
            {
                insertText: {
                    location: { index: 1 },
                    text: 'פרטי העסק\n\nשם העסק *\n_________________________________\n\nתיאור קצר *\n_________________________________\n\n'
                }
            },
            // Section 3: Locations
            {
                insertText: {
                    location: { index: 1 },
                    text: 'מיקומים\n____________  ____________  ____________  ____________\n\n'
                }
            },
            // Section 4: Addresses
            {
                insertText: {
                    location: { index: 1 },
                    text: 'כתובות העסק\nכתובת 1: עיר __________ רחוב __________ מספר __________\nכתובת 2: עיר __________ רחוב __________ מספר __________\n\n'
                }
            },
            // Section 5: Categories
            {
                insertText: {
                    location: { index: 1 },
                    text: 'קטגוריות\n____________  ____________  ____________  ____________\n\n'
                }
            },
            // Section 6: Contact
            {
                insertText: {
                    location: { index: 1 },
                    text: 'פרטי התקשרות\n\nטלפון 1: _________________________________\nטלפון 2: _________________________________\nאתר אינטרנט: _________________________________\n☐ מעוניין לקבל פניות דרך האתר\n\n'
                }
            },
            // Section 7: Referral
            {
                insertText: {
                    location: { index: 1 },
                    text: 'מקור הגעה\n_________________________________\n\n'
                }
            },
            // Footer
            {
                insertText: {
                    location: { index: 1 },
                    text: '\nתודה על הרישום! נזין את הפרטים למערכת ונעדכן אותך\n\nפרסום המונים\ninfo@pirsum-hamonim.com'
                }
            }
        ];

        // Apply all text insertions
        const batchUpdateResponse = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ requests })
        });

        if (!batchUpdateResponse.ok) {
            const error = await batchUpdateResponse.text();
            throw new Error(`Failed to update document: ${error}`);
        }

        // Return the document URL
        return Response.json({
            success: true,
            documentUrl: `https://docs.google.com/document/d/${documentId}/edit`,
            documentId: documentId
        });

    } catch (error) {
        console.error('Error creating Google Doc:', error);
        return Response.json({ 
            error: error.message || 'Failed to create Google Doc' 
        }, { status: 500 });
    }
});