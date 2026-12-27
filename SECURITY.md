# Security Policy

## Supported versions

Security fixes go into the [latest release](https://github.com/darajoukar/reveal-rtl/releases/latest) only. Please check that the problem still exists there before you report it.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Email [dara.joukar@gmail.com](mailto:dara.joukar@gmail.com?subject=Security%3A%20reveal-rtl) instead, in English or Persian, and include:

- the version and your browser and reveal.js version
- the steps to reproduce it, or a proof of concept
- what an attacker could do with it

Please give me time to publish a fix before you share the details. If you would like credit, tell me which name to use in the release notes.

## Scope

Of particular interest:

- script execution caused by the plugins themselves, for example through slide titles in the slide list, notes or exported files
- problems in the published npm packages or the `rtl-slides` skill

Out of scope:

- scripts that the author of a presentation puts in their own slides; reveal.js presentations can run any HTML and JavaScript by design
- vulnerabilities in reveal.js itself; please report those to [reveal.js](https://github.com/hakimel/reveal.js)

<div dir="rtl">

## گزارش مشکل امنیتی

لطفاً مشکل امنیتی را در Issue عمومی ننویسید. نسخه، مراحل بازتولید و اثر آن را به ایمیل بالا بفرستید و پیش از انتشار جزئیات، برای آماده شدن اصلاحیه فرصت بدهید.

</div>
