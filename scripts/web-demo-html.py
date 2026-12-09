# Online demo: phone-friendly tags for the exported index.html (full-screen on iPhone, brand colors, link preview).
import sys
p = sys.argv[1]
s = open(p).read()
s = s.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"', 'content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"')
import re
s = re.sub(r'<title>[^<]*</title>', lambda m: '''<title>GoodGame · Live demo</title>
    <meta name="description" content="Find pickup games near you, join with one tap, and build a show-up score your crew can trust." />
    <meta name="theme-color" content="#1b1915" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="GoodGame" />
    <meta property="og:title" content="GoodGame · Live demo" />
    <meta property="og:description" content="Go play outside. Find pickup games near you and show up." />
    <link rel="apple-touch-icon" href="/goodgame-demo/apple-touch-icon.png" />''', s, count=1)
s = s.replace('#root {\n        display: flex;', '#root {\n        background: #1b1915;\n        display: flex;')
open(p, 'w').write(s)
