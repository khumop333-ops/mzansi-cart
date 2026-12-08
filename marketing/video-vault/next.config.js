/** @type {import('next').NextConfig} */
module.exports = { poweredByHeader: false, outputFileTracingRoot: __dirname, async headers() { return [{source:'/:path*',headers:[{key:'X-Frame-Options',value:'DENY'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Content-Type-Options',value:'nosniff'}]}]; } };
