# Вхід через Google у RKR Fullstack Template

Для локальної перевірки достатньо твого Google-акаунта, одного тестового проєкту Google Cloud і двох змінних у кореневому `.env`. Код входу вже є в шаблоні. Якщо створюєш застосунок для замовника, спочатку домовся, хто керуватиме його Google Cloud проєктом.

## На чиєму акаунті налаштовувати

Один Google-акаунт може мати доступ до багатьох проєктів. Користувачі входять у застосунок зі своїх Google-акаунтів. Доступ до Google Cloud Console для цього їм не потрібен.

| Що розробляєш | Де створити проєкт | Хто зберігає доступ |
| --- | --- | --- |
| Локальна копія шаблону або навчальний проєкт | Під своїм Google-акаунтом | Ти |
| Власний SaaS | У Google Cloud організації свого бізнесу, якщо вона є | Ти та уповноважені члени команди |
| Продукт для клієнта | В організації клієнта або під акаунтом, який контролює клієнт | Клієнт надає тобі потрібні права |
| Внутрішній корпоративний застосунок | В організації компанії | Адміністратори компанії |

**Для клієнтського проєкту** попроси замовника створити проєкт, відкрити [IAM](https://console.cloud.google.com/iam-admin/iam) і через **Grant access** додати адресу твого Google-акаунта. Для керування OAuth передбачена роль [OAuth Config Editor](https://docs.cloud.google.com/iam/docs/roles-permissions/oauthconfig) (`roles/oauthconfig.editor`). Вона дає доступ до налаштувань і секретів OAuth. Після передачі проєкту клієнт може відкликати твої права. Передавати пароль від Google-акаунта не потрібно.

## Що саме реєструємо і навіщо

**Google Cloud проєкт** об’єднує налаштування застосунку. У ньому ти задаєш назву, яку побачить користувач, контакт підтримки, аудиторію та запитувані дозволи.

**OAuth-клієнт** описує, як конкретна версія застосунку взаємодіє з Google. Для нашого шаблону це вебзастосунок із сервером NestJS.

| Параметр | Для чого він потрібен |
| --- | --- |
| Client ID | За цим ідентифікатором Google розпізнає, який застосунок ініціював вхід. |
| Client Secret | Сервер підтверджує свою належність до цього клієнта під час обміну коду на токени. Значення залишається на сервері. |
| Authorized redirect URI | Google повертає результат входу лише на заздалегідь дозволену адресу. Це захищає код від пересилання на сторонній сайт. |

### Що відбувається після натискання Continue with Google

```mermaid
sequenceDiagram
    actor U as Користувач
    participant A as Застосунок
    participant B as NestJS і Better Auth
    participant G as Google
    U->>A: Натискає Continue with Google
    A->>B: Починає вхід
    B-->>U: Перенаправляє браузер до Google
    U->>G: Вибирає акаунт і за потреби надає згоду
    G-->>B: Через браузер повертає код на дозволену адресу
    B->>G: Обмінює код на токени
    G-->>B: Повертає токени для підтвердження особи
    B->>B: Знаходить або створює користувача в PostgreSQL
    opt Потрібна перевірка 2FA
        B-->>U: Запитує другий фактор
        U->>B: Вводить код автентифікатора або резервний код
    end
    B-->>A: Надає доступ через сесію застосунку
    A-->>U: Відкриває Dashboard
```

Пароль від Google залишається в Google. Для входу шаблон запитує лише `openid`, `email` і `profile`. Доступ до листів Gmail, файлів Drive чи подій Calendar для цього не потрібен. Деталі є в [описі серверного OAuth від Google](https://developers.google.com/identity/protocols/oauth2/web-server) та [документації Better Auth](https://better-auth.com/docs/authentication/google).

## Як налаштувати локальний вхід без Docker

### 1. Створи тестовий проєкт

Увійди в [Google Cloud Console](https://console.cloud.google.com/projectcreate) під потрібним акаунтом. Створи проєкт `RKR Fullstack Template Dev` або вибери вже створений. Переконайся, що у верхній панелі консолі вибрано саме його.

### 2. Налаштуй Google Auth Platform

1. У [Branding](https://console.cloud.google.com/auth/branding) натисни **Get started**, якщо бачиш цю кнопку. Для прикладу введи назву `RKR Studio`, свою адресу підтримки й контактну адресу розробника.
2. У [Audience](https://console.cloud.google.com/auth/audience) вибери **External** і залиш статус **Testing**. Так можна перевірити вхід зі звичайного Gmail. **Internal** підходить для застосунку, доступного лише в межах відповідної організації Google Workspace.
3. У [Data Access](https://console.cloud.google.com/auth/scopes) перевір базові дозволи. Для входу лише з `openid`, `email` і `profile` Google робить [виняток для тестових користувачів](https://support.google.com/cloud/answer/15549945?hl=en). Додавати кожну адресу до **Test users** не потрібно. Якщо розшириш дозволи, перевір цю вимогу знову.

### 3. Створи OAuth-клієнт

Відкрий [Clients](https://console.cloud.google.com/auth/clients), натисни **Create client** і заповни поля.

| Поле | Значення |
| --- | --- |
| Application type | Web application |
| Name | RKR Studio Local |
| Authorized redirect URIs | `http://localhost:9777/api/auth/callback/google` |
| Authorized JavaScript origins | Для цього серверного сценарію можна залишити порожнім |

Використовуй саме порт **9777**. Vite передає запити з `/api` до NestJS на порту 3000. Шлях `/api/auth/callback/google` приймає відповідь Google, а `/dashboard` відкривається вже після входу.

Натисни **Create** та збережи **Client ID** і **Client Secret** у менеджері секретів.

### 4. Передай значення серверу

Створи або доповни файл `.env` у корені репозиторію поруч із `package.json`. Для `dev:local` достатньо додати ці два рядки й замінити приклади значеннями одного OAuth-клієнта.

```dotenv
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
```

Збережи решту налаштувань. `BETTER_AUTH_SECRET` має окреме призначення. Не додавай ключі Google в `.env.example`, змінні `VITE_*` або Git.

Для чистої копії спочатку виконай `npm ci`. Якщо застосунок уже працює, зупини його й запусти з кореня репозиторію.

```sh
npm run dev:local
```

### 5. Перевір результат

1. Відкрий [список провайдерів](http://localhost:9777/api/v1/providers). Поле `google` має дорівнювати `true`. Це означає, що API отримав обидві змінні. Google перевірить їх під час входу.
2. У приватному вікні відкрий [сторінку входу](http://localhost:9777/sign-in), натисни **Continue with Google** та вибери акаунт.
3. Якщо застосунок попросить [другий фактор](two-factor.md), введи код. Перевір, що відкрився Dashboard і після оновлення сторінки ти залишаєшся в системі.

Якщо кнопка відсутня або Google показує `redirect_uri_mismatch`, відкрий [таблицю типових помилок](google-oauth.md#якщо-щось-пішло-не-так).

## Що повторювати для наступного продукту

[Правила Google](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance) вимагають розділяти тестові та виробничі проєкти. Для кожного незалежного продукту рекомендую таку структуру.

| Проєкт Google Cloud | OAuth-клієнт | Адреса повернення |
| --- | --- | --- |
| Atlas Development | Atlas Local | `http://localhost:9777/api/auth/callback/google` |
| Atlas Development | Atlas Staging | `https://staging.example.com/api/auth/callback/google` |
| Atlas Production | Atlas Web | `https://app.example.com/api/auth/callback/google` |

Для нового продукту повтори налаштування власника, брендингу, аудиторії, клієнтів і ключів. Код React, NestJS, Better Auth і міграції вже є в шаблоні. Для наступного релізу того самого продукту з незмінним доменом використовуй наявні налаштування.

Перед публікацією задай серверу фактичний `APP_URL` через HTTPS та ключі виробничого клієнта. Перевір статус публікації в **Audience** і пройди [чекліст налаштування й запуску](google-oauth.md#чекліст-для-копіювання).
