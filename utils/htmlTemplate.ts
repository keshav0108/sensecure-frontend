export function generateHTMLPage(encryptedBlob: string): string {
    return `
  <!DOCTYPE html>
  <html><head><meta charset="UTF-8"><title>Secure Image</title></head>
  <body>
  <h2>Enter Password</h2>
  <input type="password" id="password" />
  <button onclick="decrypt()">Unlock</button><br><br>
  <img id="image" style="display:none; max-width:100%;" />
  <script>
  const encryptedBase64 = \`${encryptedBlob}\`;
  
  async function decrypt() {
    const password = document.getElementById('password').value;
    const encryptedBytes = Uint8Array.from(atob(encryptedBase64), c => c.charCodeAt(0));
    const salt = encryptedBytes.slice(0, 16);
    const iv = encryptedBytes.slice(16, 28);
    const tag = encryptedBytes.slice(28, 44);
    const ciphertext = encryptedBytes.slice(44);
  
    try {
      const keyMaterial = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), { name: "PBKDF2" }, false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: 1000000, hash: "SHA-256" }, keyMaterial, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv, tagLength: 128 }, key, new Uint8Array([...ciphertext, ...tag]));
      const url = URL.createObjectURL(new Blob([decrypted]));
      document.getElementById('image').src = url;
      document.getElementById('image').style.display = 'block';
    } catch (e) {
      alert('Incorrect password or corrupt image.');
    }
  }
  </script>
  </body></html>`;
  }
  