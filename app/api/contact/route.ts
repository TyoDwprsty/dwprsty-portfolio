import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { prisma } from '@/lib/prisma'

const LIMITS = { name: 120, email: 254, message: 5000 }
/** Nobody types a name, email and message this fast; scripts do. */
const MIN_FILL_MS = 2500

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Emails the message through Resend. Returns false (and logs why) when that isn't possible. */
async function notifyByEmail(name: string, email: string, message: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn('Contact API: RESEND_API_KEY is not set; the message is only saved for the admin.')
    return false
  }
  const [n, e, m] = [name, email, message].map(escapeHtml)
  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: 'Portfolio Contact <dwi@dprasetyo.com>',
      to: 'dwi@dprasetyo.com',
      replyTo: email,
      subject: `New message from ${name} via Portfolio`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #cb2957; margin-top: 0;">New Contact Form Submission</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #555; width: 80px;">Name</td>
              <td style="padding: 8px 0; color: #333;">${n}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #555;">Email</td>
              <td style="padding: 8px 0; color: #333;"><a href="mailto:${e}" style="color: #cb2957;">${e}</a></td>
            </tr>
          </table>
          <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;" />
          <h3 style="color: #555; margin-bottom: 8px;">Message</h3>
          <p style="color: #333; line-height: 1.6; white-space: pre-wrap;">${m}</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 16px 0;" />
          <p style="color: #999; font-size: 12px;">Sent from your portfolio contact form at dprasetyo.com. Also in the admin panel under Messages.</p>
        </div>
      `,
    })
    if (error) {
      console.error('Contact API: Resend error:', error)
      return false
    }
    return true
  } catch (err) {
    console.error('Contact API: email failed:', err)
    return false
  }
}

/**
 * Contact form. The message is saved for the admin panel first; the email
 * notification is a bonus on top. The visitor gets an error only when the
 * message could be neither saved nor emailed.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const field = (key: keyof typeof LIMITS) =>
    typeof body?.[key] === 'string' ? (body[key] as string).trim().slice(0, LIMITS[key]) : ''
  const name = field('name')
  const email = field('email')
  const message = field('message')

  // Spam traps. A bot gets the same answer as a person, so it has nothing to adapt
  // to, but its message is neither saved nor emailed.
  const honeypot = typeof body?.website === 'string' && body.website.trim() !== ''
  const tooFast = typeof body?.elapsed === 'number' && body.elapsed < MIN_FILL_MS
  if (honeypot || tooFast) {
    console.warn(`Contact API: dropped likely spam (${honeypot ? 'honeypot filled' : `sent ${body?.elapsed} ms after load`}).`)
    return NextResponse.json({ success: true }, { status: 200 })
  }

  if (!name || !email || !message) {
    return NextResponse.json({ error: 'Name, email, and message are required.' }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 })
  }

  let savedId: string | null = null
  try {
    const saved = await prisma.contactMessage.create({ data: { name, email, message } })
    savedId = saved.id
  } catch (err) {
    console.error('Contact API: could not save the message:', err)
  }

  const emailed = await notifyByEmail(name, email, message)

  if (savedId && emailed) {
    await prisma.contactMessage.update({ where: { id: savedId }, data: { email_sent: true } }).catch((err) => {
      console.error('Contact API: could not mark the message as emailed:', err)
    })
  }

  if (!savedId && !emailed) {
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again later.' },
      { status: 500 }
    )
  }
  return NextResponse.json({ success: true }, { status: 200 })
}
