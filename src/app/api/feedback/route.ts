import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const type = clean(body.type, 40);
    const message = clean(body.message, 4000);
    const email = clean(body.email, 200);
    const page = clean(body.page, 300);
    const userId = clean(body.userId, 128);
    const aiResponseId = clean(body.aiResponseId, 128);
    const rating = ['string', 'number'].includes(typeof body.rating) ? body.rating : null;

    if (!message && !rating) {
      return NextResponse.json({ error: 'Message or rating required' }, { status: 400 });
    }

    const db = getAdminDb();
    
    const feedback = {
      type: type || 'general',
      message: message || '',
      email: email || '',
      page: page || '',
      userId: userId || null,
      aiResponseId: aiResponseId || null,
      rating: rating || null,
      createdAt: new Date(),
      status: 'new',
    };

    const docRef = await db.collection('feedback').add(feedback);

    // Send email notification (optional)
    if (process.env.RESEND_API_KEY && message) {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || 'TrialMatchRX <alerts@mytrialmatchrx.com>',
            to: 'trialmatchrx@ijelany.com',
            subject: `[Feedback] ${type || 'General'}: ${message.substring(0, 50)}...`,
            html: `
              <h2>New Feedback Received</h2>
              <p><strong>Type:</strong> ${esc(type || 'General')}</p>
              <p><strong>Page:</strong> ${esc(page || 'N/A')}</p>
              <p><strong>User Email:</strong> ${esc(email || 'Not provided')}</p>
              <p><strong>User ID:</strong> ${esc(userId || 'Anonymous')}</p>
              <hr />
              <p><strong>Message:</strong></p>
              <p>${esc(message).replace(/\n/g, '<br/>')}</p>
              <hr />
              <p><small>Feedback ID: ${docRef.id}</small></p>
            `,
          }),
        });
      } catch (emailError) {
        console.error('Failed to send feedback email:', emailError);
      }
    }

    return NextResponse.json({ success: true, id: docRef.id });
  } catch (error) {
    console.error('Feedback error:', error);
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 });
  }
}
