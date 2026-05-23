export interface CredentialsEmailPayload {
  to: string;
  firstName: string;
  password: string;
  subject: string;
}

export function buildCredentialsEmail(payload: CredentialsEmailPayload): {
  to: string;
  subject: string;
  html: string;
  text: string;
} {
  const { to, firstName, password, subject } = payload;

  const html = `
<div style="font-family:sans-serif;max-width:480px;margin:0 auto">
  <h2>${subject}</h2>
  <p>Hola ${firstName},</p>
  <p>Tu cuenta en <strong>Roomzone</strong> ha sido creada. Estas son tus credenciales:</p>
  <p><strong>Email:</strong> ${to}</p>
  <p><strong>Contraseña:</strong> <code style="background:#f4f4f4;padding:2px 6px;border-radius:4px">${password}</code></p>
  <p>Entra en la app, donde se te pedirá que cambies tu contraseña antes de continuar.</p>
  <p>Saludos,<br>El equipo de Roomzone</p>
</div>`.trim();

  const text = `${subject}\n\nHola ${firstName},\n\nTu cuenta en Roomzone ha sido creada.\n\nEmail: ${to}\nContraseña: ${password}\n\nEntra en la app y cambia tu contraseña.`;

  return { to, subject, html, text };
}
