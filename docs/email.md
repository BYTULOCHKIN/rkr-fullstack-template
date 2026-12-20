# Пошта для нового проєкту

## Локальна розробка

1. У корені репозиторію виконай `npm ci` для першого встановлення, далі запускай `npm run dev:local`.
2. Зареєструйся на [localhost:9777/sign-up](http://localhost:9777/sign-up). Для тесту підійде унікальна адреса на кшталт `alex@example.test` і пароль від 10 символів.
3. Відкрий [Mailpit](http://localhost:8025), вибери лист **Verify your email** і натисни **Verify email**. Потім увійди в застосунок.
4. Якщо посилання застаріло, [запроси нове](http://localhost:9777/verify-email). Для відновлення пароля відкрий [Forgot password](http://localhost:9777/forgot-password).

У режимі `dev:local` усі адреси потрапляють в одну локальну скриньку. Команда примусово задає локальний SMTP навіть за наявності налаштувань Resend у середовищі. Під час першого запуску потрібні доступ до GitHub і системна утиліта `tar`. Скрипт завантажує [офіційний архів Mailpit](https://github.com/axllent/mailpit/releases/tag/v1.35.1), звіряє SHA-256 і кешує програму в `.local-data/bin`. Повідомлення зберігаються в `.local-data/mailpit.db`. Старі текстові листи залишаються в `.local-data/mail`. Увесь каталог .local-data містить приватні дані.

Якщо порт 1025 (SMTP) або 8025 (браузер) зайнятий, зупини інший екземпляр Mailpit. Запускай тільки один варіант інфраструктури. З Docker використовуй `npm run setup` та `npm run dev` з локальними значеннями з `.env.example`. Docker має окремі базу користувачів і скриньку.

## Підключення Resend для staging або production

Для кожного застосунку і середовища окремо виконай ці кроки.

1. У [Resend Domains](https://resend.com/domains) додай домен відправника, наприклад `notify.example.com`. Скопіюй записи DNS для відправки з кабінету в панель свого DNS-провайдера і дочекайся статусу **Verified**. [Інструкція Resend про домени](https://resend.com/docs/dashboard/domains/introduction).
2. У [API Keys](https://resend.com/api-keys) створи ключ з правом відправки для цього домену. Збережи ключ у сховищі секретів API. Використовуй окремі ключі для staging і production.
3. Додай такі змінні до середовища серверного застосунку. Заміни приклади власними значеннями. Локально для звичайного запуску через `npm run dev` API читає кореневий `.env`. Контейнеру передай ці змінні під час запуску.

```dotenv
APP_URL=https://app.example.com
MAIL_PROVIDER=resend
MAIL_FROM="Example Studio <hello@notify.example.com>"
MAIL_BRAND="Example Studio"
RESEND_API_KEY=replace_with_server_secret
```

4. Перезапусти API. Перевір реєстрацію з адресою, яку контролюєш, та статус листа в [Resend Emails](https://resend.com/emails). Переконайся, що кнопка веде на правильний `APP_URL` і що за посиланням можна увійти. Перевір відновлення пароля та обидві скриньки при зміні адреси.

`APP_URL` має збігатися з публічним origin фронтенду без кінцевого слеша. Для production потрібен HTTPS. Ключі не повинні потрапляти у змінні `VITE_*`, журнали або Git. [Resend через Nodemailer](https://resend.com/docs/send-with-nodemailer-smtp) використовує TLS на `smtp.resend.com:465`. Перевір, що хостинг дозволяє вихідні підключення до цього порту. При `MAIL_PROVIDER=resend` значення `SMTP_URL` ігнорується.

Для іншого провайдера задай `MAIL_PROVIDER=smtp`, `SMTP_URL` і `MAIL_FROM`. Щоб повернути локальну доставку, запусти `npm run dev:local` або вкажи `smtp://127.0.0.1:1025` для локального Mailpit і режим `smtp`.

## Шаблони

Спільний макет і тексти знаходяться в `apps/api/src/mail-template.tsx`. Назву в шапці задає `MAIL_BRAND`. Листи мають версії HTML і plain text. У Mailpit можна перевірити обидві версії.

| Подія | Одержувач | Тема |
| --- | --- | --- |
| Реєстрація, повторне підтвердження або перевірка нової адреси | Власник адреси, яку потрібно підтвердити | Verify your email |
| Відновлення пароля | Поточна адреса | Reset your password |
| Погодження зміни адреси | Попередня адреса | Confirm email change |
| Зміна пароля | Поточна адреса | Your password changed |
| Увімкнення 2FA | Поточна адреса | Two-factor authentication enabled |
| Вимкнення 2FA | Поточна адреса | Two-factor authentication disabled |
| Заміна резервних кодів | Поточна адреса | New backup codes generated |

Після погодження зміни адреси Better Auth надсилає ще один лист на нову адресу. Сповіщення про зміну пароля не містить посилань.
