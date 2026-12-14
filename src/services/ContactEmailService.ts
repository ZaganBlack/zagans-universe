import emailjs from '@emailjs/browser';

export interface ContactMessage {
    name: string;
    email: string;
    subject: string;
    message: string;
}

let sending = false;
let lastSuccess = 0;
export function contactCooldownSeconds(): number {
    return Math.max(0, Math.ceil((lastSuccess + 30000 - Date.now()) / 1000));
}
export function validateContactMessage(input: ContactMessage): string | null {
    const { name, email, subject, message } = input;
    if (![name, email, subject, message].every(value => value.trim())) return 'Please complete all fields.';
    if (name.length > 100 || email.length > 254 || subject.length > 150 || message.length > 5000) return 'One or more fields exceed the character limit.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Please enter a valid email address.';
    return null;
}

export function isContactEmailConfigured(): boolean {
    return [import.meta.env.VITE_EMAILJS_SERVICE_ID,
    import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
    import.meta.env.VITE_EMAILJS_PUBLIC_KEY].every(value => typeof value === 'string' && value.trim().length > 0);
}

export async function sendContactMessage(input: ContactMessage): Promise<void> {
    if (sending) throw new Error('A message is already being sent.');
    if (!isContactEmailConfigured()) throw new Error('Contact service is not configured.');
    const { name, email, subject, message } = input;
    const error = validateContactMessage(input);
    if (error) throw new Error(error);
    if (contactCooldownSeconds()) throw new Error('Please wait before sending another message.');
    sending = true;
    try {
        await emailjs.send(
            import.meta.env.VITE_EMAILJS_SERVICE_ID,
            import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
            { from_name: name.trim(), from_email: email.trim(), message: `Subject: ${subject.trim()}\n\n${message.trim()}` },
            { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY },
        );
        lastSuccess = Date.now();
    } finally {
        sending = false;
    }
}
