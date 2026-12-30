# bundles src/ -> game.js, and dist/17-of-me.html (everything in one file, host it anywhere)
set -e
npx esbuild src/main.js --bundle --minify --format=iife --outfile=game.js --log-level=warning
python3 - <<'P'
import base64,os
h=open('index.html').read();g=open('game.js').read().replace('</script','<\\/script');c=base64.b64encode(open('assets/chars.glb','rb').read()).decode()
U=lambda f:'data:image/webp;base64,'+base64.b64encode(open(f,'rb').read()).decode()
S='<script>window.__SHEETS__='+repr({k:U('assets/'+k+'.webp') for k in('detail','env')})+'</script>'
h=h.replace('<script src="assets/tree.js"></script>','<script>'+open('assets/tree.js').read()+'</script>').replace('<!--CHARS-->',S+'<script>window.__CHARS__="'+c+'"</script>').replace('<script src="game.js"></script>','<script>'+g+'</script>')
os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(h);print(len(h)//1024,'KB')
P
# the hosted copy also counts visits with Vercel Web Analytics (nothing loads in other copies)
python3 - <<'P'
h=open('dist/index.html').read();t='<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script><script defer src="/_vercel/insights/script.js"></script>'
i=h.index('</head>');open('../public/index.html','w').write(h[:i]+t+h[i:])
P
