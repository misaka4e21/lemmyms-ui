# Design

## Context

See proposal.md for motivation. The profile page has one registration detail request in `viewRegistration()`. The response can be a successful application, a `not_found` failure, or another failure. The JavaScript client maps an HTTP error JSON body to a `LemmyError` whose `name` is the body's `error` value and whose `status` is the HTTP status. It reads the body's `message` field into `message` and discards the body's `cause` field, so the phrase "Record not found" is unavailable to the caller.

Custom strings that are not in the `lemmy-translations` submodule live in `local-translations.json`. `generate_translations.js` merges that overlay into each catalog before writing the gitignored TypeScript modules in `src/shared/translations/`. The frontend ships 62 locale catalogs.

## Goals / Non-Goals

**Goals:**

- Present a missing registration application as a normal empty state.
- Keep genuine request failures in the existing error state.
- Provide the empty-state message for every shipped locale.
- Verify both branches in the existing profile test.

**Non-Goals:**

- Changing the registration application list or its approve and deny actions.
- Calling the detail endpoint while loading a profile or user list.
- Adding a retry control to the dialog.
- Changing backend responses or error codes.

## Decisions

### Detect the backend error code, not the HTTP status alone

Use `err.name === "not_found"` from the failed request state. Requiring the error code avoids treating an unrelated proxy or deployment 404 as an empty application. The `status === 404` value can be used as a diagnostic or secondary check, but it is not sufficient by itself. Parsing `err.message` does not work because the client leaves it empty for this response.

Alternative considered: treat every HTTP 404 as an empty state. Rejected because a misconfigured route or reverse proxy would silently look like "no application".

### Add a dedicated empty state to the dialog

Add a `registrationEmpty` flag beside the existing loading, answer, and error state. Reset it when the profile changes and at the start of each request. Render it after the loading branch and before the answer branch, with `role="status"` so assistive technology announces it as information. Keep `role="alert"` for the existing error branch.

Alternative considered: keep one message string and swap its text. Rejected because the empty state and the failure state need different semantics and different translation keys.

### Store translations in the local overlay for all 62 locales

Add `no_registration_application` to `local-translations.json` for every locale catalog. Run `pnpm translations:generate` so each generated module, including the i18next type file, contains the key. The overlay is the committed source for custom strings, while the submodule is a separate pinned repository and the generated modules are ignored by git.

Alternative considered: edit the 62 JSON files in the `lemmy-translations` submodule. Rejected because it would require a second repository commit and would not follow the existing overlay pattern for custom strings.

The translations to add are:

| Locale | Message |
| --- | --- |
| ar | هذا المستخدم ليس لديه طلب تسجيل. |
| as | এই ব্যৱহাৰকাৰীৰ কোনো পঞ্জীয়ন আবেদন নাই। |
| bg | Този потребител няма кандидатура за регистрация. |
| bn | এই ব্যবহারকারীর কোনো নিবন্ধন আবেদন নেই। |
| br | N'eus ket a c'houlenn enskrivadur gant an implijer-mañ. |
| bs | Ovaj korisnik nema prijavu za registraciju. |
| ca | Aquest usuari no té cap sol·licitud de registre. |
| cs | Tento uživatel nemá žádost o registraci. |
| cy | Nid oes gan y defnyddiwr hwn gais cofrestru. |
| da | Denne bruger har ingen oprettelsesansøgning. |
| de | Dieser Benutzer hat keinen Registrierungsantrag. |
| el | Αυτός ο χρήστης δεν έχει αίτηση εγγραφής. |
| en | This user has no registration application. |
| eo | Ĉi tiu uzanto ne havas aliĝpeton. |
| es | Este usuario no tiene ninguna solicitud de registro. |
| et | Sellel kasutajal pole registreerumistaotlust. |
| eu | Erabiltzaile honek ez du erregistro-eskaerarik. |
| fa | این کاربر هیچ درخواست ثبت‌نامی ندارد. |
| fi | Tällä käyttäjällä ei ole jäsenyyshakemusta. |
| fr | Cet utilisateur n'a aucune demande d'inscription. |
| ga | Níl aon iarratas cláraithe ag an úsáideoir seo. |
| gl | Este usuario non ten ningunha solicitude de rexistro. |
| got | Nist bida gamēleinōs þis gabrukjins. |
| he | למשתמש זה אין בקשת רישום. |
| hi | इस उपयोगकर्ता के पास कोई पंजीकरण आवेदन नहीं है। |
| hr | Ovaj korisnik nema prijavu za registraciju. |
| hu | Ennek a felhasználónak nincs regisztrációs jelentkezése. |
| hy | Այս օգտատերը գրանցման հայտ չունի։ |
| id | Pengguna ini tidak memiliki aplikasi pendaftaran. |
| is | Þessi notandi hefur enga skráningarumsókn. |
| it | Questo utente non ha alcuna domanda di registrazione. |
| ja | このユーザーには新規登録申し込みがありません。 |
| ka | ამ მომხმარებელს რეგისტრაციის განაცხადი არ აქვს. |
| kk | Бұл пайдаланушының тіркелу өтініші жоқ. |
| km | អ្នកប្រើប្រាស់នេះមិនមានពាក្យសុំចុះឈ្មោះទេ។ |
| ko | 이 사용자에게는 등록 신청이 없습니다. |
| lt | Šis naudotojas neturi registracijos paraiškos. |
| lv | Šim lietotājam nav reģistrācijas pieteikuma. |
| mk | Овој корисник нема апликација за регистрација. |
| ml | ഈ ഉപയോക്താവിന് രജിസ്ട്രേഷൻ അപേക്ഷയില്ല. |
| mnc | ᡝᡵᡝ ᠪᠠᡳᡨᠠᡵᠠᠰᡳ ᠪᡳᡨᡥᡝᠯᡝᠮᡝ ᠪᠠᡳᡍᠠᠨᠠᡵᠠ ᠪᡳᡨᡥᡝ ᠠᡴᡡ᠉ |
| nb_NO | Denne brukeren har ingen registreringssøknad. |
| nl | Deze gebruiker heeft geen registratieaanvraag. |
| nn | Denne brukaren har ingen registreringssøknad. |
| oc | Aqueste utilizaire a pas cap de candidatura d'inscripcion. |
| pl | Ten użytkownik nie ma podania o członkostwo. |
| pt_BR | Este usuário não tem nenhuma solicitação de cadastro. |
| pt | Este utilizador não tem qualquer candidatura de registo. |
| ro | Acest utilizator nu are nicio cerere de înregistrare. |
| ru | У этого пользователя нет заявки на регистрацию. |
| sk | Tento používateľ nemá žiadosť o registráciu. |
| sl | Ta uporabnik nima prijave za registracijo. |
| sq | Ky përdorues nuk ka aplikacion regjistrimi. |
| sr_Latn | Ovaj korisnik nema prijavu za registraciju. |
| sv | Den här användaren har ingen registreringsansökan. |
| ta | இந்தப் பயனருக்கு பதிவு விண்ணப்பம் இல்லை. |
| th | ผู้ใช้นี้ไม่มีใบสมัครลงทะเบียน |
| tr | Bu kullanıcının kayıt başvurusu yok. |
| uk | У цього користувача немає заявки на реєстрацію. |
| vi | Người dùng này không có yêu cầu đăng ký. |
| zh | 该用户没有注册申请。 |
| zh_Hant | 此使用者沒有註冊申請。 |

### Test the two failure classifications

Extend `Profile.test.ts` with a failed request whose error name is `not_found` and assert that the dialog contains the empty-state message and no alert. Keep the existing generic failure test to prove other failures still produce an alert.

## Risks / Trade-offs

- Sparse locale catalogs such as Gothic and Manchu have limited modern vocabulary → use the best-effort strings above and flag them for native review if those locales become actively maintained.
- A future backend error could reuse HTTP 404 without the `not_found` code → the client keeps showing the error state and does not hide the problem.
- Using a new translation key increases the i18next key union → regenerate the type file with the standard script and keep the generated output out of source control.

## Migration Plan

No data migration or rollout step is needed. Reverting the change restores the previous generic error message and removes the unused key from the overlay.
