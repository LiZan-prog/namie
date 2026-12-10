import { EYE } from '../lib/dom.js';

export function login() {
    return `<div class="login"><div class="box"><h1 style="font-size:24px;font-weight:700">Welcome to Kashiba Mini Hospital</h1><p style="color:var(--mut);margin:4px 0 8px">Sign in to manage patient medication.</p>
 <form id="lf"><div class="f"><label>Email</label><input type="email" required value="pharmacist@clinic.com"></div>
 <div class="f"><label>Password</label><div class="pw"><input type="password" required placeholder="Password" value="password123"><button type="button" data-a="pw" aria-label="Show password">${EYE}</button></div></div>
 <button class="btn p" style="width:100%;margin-top:18px;padding:10px">Sign in</button></form></div></div>`;
}
