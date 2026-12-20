# Google OAuth для нового проєкту

Якщо налаштовуєш вхід уперше, почни з [пояснення OAuth, вибору акаунта та прикладу для локальної розробки](google-sign-in.md).

Код входу вже є в шаблоні. Для нового застосунку налаштуй Google Cloud і передай дві змінні серверу. Якщо Google-вхід не потрібен, залиш обидва значення порожніми. Кнопка зникне, а вхід через email і пароль працюватиме далі.

## Як організувати кілька проєктів

[Правила Google](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance) вимагають окремих Google Cloud проєктів для тестування й production. Для незалежних продуктів і різних замовників рекомендую окрему пару проєктів на кожен продукт. Створюй їх в організації власника продукту, щоб при передачі коду він зберіг доступ до налаштувань і міг змінювати секрети.

| Середовище | Приклад Google Cloud проєкту | OAuth-клієнт типу Web application |
| --- | --- | --- |
| Локальна розробка | Atlas Development | Atlas Local |
| Staging | Atlas Development | Atlas Staging |
| Production | Atlas Production | Atlas Web |

Для наступного продукту скопіюй цю схему з його назвою. У межах того самого застосунку й середовища повторно використовуй клієнт для наступних релізів. Після зміни домену додай точний новий URI до відповідного клієнта, зміни APP_URL і після перевірки прибери старий URI. У production не додавай localhost чи тестові домени.

## 1. Налаштуй Google Auth Platform

1. У [Google Cloud Console](https://console.cloud.google.com/projectcreate) створи або вибери проєкт потрібного середовища. Перевір його назву у верхній панелі.
2. Відкрий [Google Auth Platform → Branding](https://console.cloud.google.com/auth/branding). Якщо бачиш **Get started**, заповни назву застосунку, адресу підтримки та контакт розробника. Для публічного застосунку підготуй домен, домашню сторінку й політику приватності.
3. У [Audience](https://console.cloud.google.com/auth/audience) вибери **External** для звичайних Google-акаунтів. **Internal** підходить для доступу лише в межах відповідної Google Workspace організації. Для базового входу через Google діє [виняток у режимі Testing](https://support.google.com/cloud/answer/15549945?hl=en). Якщо запитуєш додаткові дозволи, додай адреси команди до **Test users**.
4. Перевір [Data Access](https://console.cloud.google.com/auth/scopes). Для входу шаблон запитує лише `openid`, `email` і `profile`. Доступ до Gmail, Calendar чи Drive для цього не потрібен.
5. Відкрий [Clients](https://console.cloud.google.com/auth/clients) → **Create client** → **Web application**. Назви клієнт за продуктом і середовищем.

## 2. Вкажи адресу повернення

У **Authorized redirect URIs** додай адресу з відповідного рядка. Заміни приклади доменів на власні.

| Середовище | APP_URL | Authorized redirect URI |
| --- | --- | --- |
| Local | `http://localhost:9777` | `http://localhost:9777/api/auth/callback/google` |
| Staging | `https://staging.example.com` | `https://staging.example.com/api/auth/callback/google` |
| Production | `https://app.example.com` | `https://app.example.com/api/auth/callback/google` |

Формула — публічний `APP_URL` без кінцевого слеша плюс `/api/auth/callback/google`. Відкривай сайт саме за цим origin. Google звіряє протокол, домен, порт і шлях. `localhost` та `127.0.0.1` відрізняються.

Локально Vite передає `/api` на NestJS. Тому порт API 3000 у Google вказувати не потрібно. У production проксі також має передавати `/api/auth/*` на NestJS зі збереженням шляху й параметрів запиту. Для цього серверного сценарію достатньо **Authorized redirect URIs**. Поле **Authorized JavaScript origins** не замінює адресу повернення.

Натисни **Create**. Збережи Client ID та Client Secret у менеджері секретів. Якщо завантажуєш JSON із ключами, тримай його поза репозиторієм.

## 3. Передай ключі NestJS

Для Docker спочатку виконай `npm run setup`. Потім доповни кореневий `.env`. Для `npm run dev:local` можна створити кореневий `.env` лише з двома змінними Google. Цей режим сам задає APP_URL, DATABASE_URL і BETTER_AUTH_SECRET.

```dotenv
GOOGLE_CLIENT_ID=replace-with-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=replace-with-client-secret
```

Підстав реальні значення. Збережи решту налаштувань, зокрема наявний BETTER_AUTH_SECRET. Це окремий секрет Better Auth. Змінні Google зчитує сервер. Не додавай префікс `VITE_`, не записуй секрети в `.env.example`, браузерний код, документацію чи Git.

Після зміни повністю перезапусти `npm run dev:local` або `npm run dev`. У production передай обидві змінні й HTTPS-адресу APP_URL через налаштування сервісу API, потім перезапусти його.

## 4. Перевір вхід

1. Відкрий [список провайдерів](http://localhost:9777/api/v1/providers). Значення `true` у полі `google` означає, що сервер бачить обидва значення. Їхню дійсність перевірить Google під час входу.
2. У приватному вікні відкрий [сторінку входу](http://localhost:9777/sign-in), натисни **Continue with Google** і вибери тестовий акаунт.
3. Google поверне браузер до обробника Better Auth. Якщо з’явиться запит [2FA](two-factor.md), введи код. Після успішного входу відкриється `/dashboard`.
4. Перезавантаж сторінку, перевір профіль, вийди та переконайся, що `/projects` знову вимагає входу.
5. Перед релізом перевір статус публікації в **Audience**, виконай запити Google щодо верифікації, якщо вони є, і повтори вхід на бойовому домені. Для публічного External застосунку перевір доступ із незалежного акаунта.

## Якщо щось пішло не так

| Симптом | Що перевірити |
| --- | --- |
| Кнопки немає | Перевір `/api/v1/providers`, обидві змінні, кореневий `.env` та перезапуск API. Помилка мережі також приховує кнопку. |
| `redirect_uri_mismatch` | Порівняй значення `redirect_uri` із запиту Google та URI у Clients символ за символом. Перевір, який клієнт і проєкт вибрані. |
| `invalid_client` | Звір пару ID та Secret одного клієнта. Перевір, чи секрет не відкликано. |
| `access_denied` | Перевір Audience, Test users, обмеження організації та чи користувач не скасував вхід. |
| Після входу знову форма входу | Перевір APP_URL, проксі, cookies, HTTPS і доступність БД. Не змінюй домен під час входу. |
| Секрет потрапив у Git | Негайно заміни скомпрометований секрет у Google, онови API і відклич старий. Видалення рядка з файлу не відкликає ключ. |

## Чекліст для копіювання

- [ ] Власник продукту має доступ до Google Cloud проєктів.
- [ ] Тестовий і production проєкти розділені.
- [ ] Назва, контакти, домени, аудиторія та дозволи відповідають продукту.
- [ ] Кожне середовище має свій вебклієнт і точну адресу повернення.
- [ ] Секрети збережено поза Git, API перезапущено.
- [ ] Реальний вхід, перезавантаження, вихід і відмова у згоді перевірені.
- [ ] Для публічного запуску перевірено статус публікації й вимоги Google.

Локальні інтеграційні тести імітують відповіді Google. Реальні ключі для CI не потрібні.

Довідка — [Google Auth Platform](https://developers.google.com/workspace/guides/configure-oauth-consent), [створення OAuth-клієнта](https://developers.google.com/workspace/guides/create-credentials), [Better Auth Google](https://better-auth.com/docs/authentication/google).
