# Como hospedar o Medhome

Copie as pastas deste zip por cima do repositório (mesmos caminhos) e faça commit/push.

## 1. Back-end (Django) no PythonAnywhere — grátis, o SQLite não se perde
1. Crie uma conta "Beginner" em pythonanywhere.com (o usuário vira o domínio: USUARIO.pythonanywhere.com).
2. Abra um console Bash e rode:
   git clone https://github.com/alan-77/consumo-api-medhome.git
   cd "consumo-api-medhome/PROJETO ALAN/back/medhome"
   mkvirtualenv medhome --python=python3.13
   pip install -r requirements.txt
   python manage.py migrate
3. Aba Web > Add a new web app > Manual configuration > Python 3.13.
   - Source code: /home/USUARIO/consumo-api-medhome/PROJETO ALAN/back/medhome
   - Virtualenv: /home/USUARIO/.virtualenvs/medhome
4. Clique no arquivo WSGI e troque todo o conteúdo por:
   import os, sys
   path = '/home/USUARIO/consumo-api-medhome/PROJETO ALAN/back/medhome'
   if path not in sys.path:
       sys.path.insert(0, path)
   os.environ['DJANGO_SETTINGS_MODULE'] = 'medhome.settings'
   from django.core.wsgi import get_wsgi_application
   application = get_wsgi_application()
5. Reload. Teste: https://USUARIO.pythonanywhere.com/admin/

## 2. Front-end (Ionic) na Vercel
1. Em environment.prod.ts, troque SEU-USUARIO pelo usuário do PythonAnywhere. Commit + push.
2. vercel.com > Add New Project > importar o repo.
   - Root Directory: PROJETO ALAN/Medhome  (o vercel.json já define build e pasta www)
3. Deploy. O link *.vercel.app já é aceito pelo CORS do back.
