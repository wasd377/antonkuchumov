# Антон Кучумов (WasD) — Homepage & Scientific Publications

Трёхъязычная (RU / EN / ZH-Hans) статическая визитка и витрина научных публикаций Антона Кучумова в классическом ASCII-стиле **SoGamed**. Сайт публикуется на GitHub Pages как чистый статический HTML + CSS + JS без фронтенд-фреймворков и внешних зависимостей.

Полные тексты и PDF статей на сайте не размещаются — для каждой работы публикуются расширенная структурированная аннотация (RU / EN / ZH-Hans), ключевые слова, список литературы, метаданные для цитирования и прямая ссылка на официальную страницу журнала. DOI добавляется только если `https://doi.org/<doi>` открывает запись.

## Возможности для международной индексации

- **Статические языковые версии без JS-перевода:** главная страница (`/`, `/en/`, `/zh/`), каталог публикаций (`/papers/`, `/en/papers/`, `/zh/papers/`), каталог прессы (`/press/`, `/en/press/`, `/zh/press/`) и отдельные страницы каждой статьи (`/papers/<slug>/`, `/en/papers/<slug>/`, `/zh/papers/<slug>/`) со взаимными тегами `hreflang` (`ru`, `en`, `zh-Hans`, `x-default`) и `canonical`.
- **Академические метаданные:** Highwire Press (`citation_title`, `citation_author`, `citation_journal_title`, `citation_publication_date`, `citation_issn`, `citation_doi`, `citation_abstract_html_url`, `citation_public_url`), Dublin Core (`DC.*`) и Schema.org JSON-LD (`Person`, `CollectionPage`, `ScholarlyArticle` со связями `translationOfWork` / `workTranslation` и `sameAs` на журнал/DOI).
- **Инструменты цитирования:** готовый блок **Цитирование** на каждой странице — копирование в один клик в форматах **APA**, **BibTeX**, **RIS**, **ГОСТ** и скачивание файла `citation.ris` для Zotero / Mendeley / EndNote.
- **Оптимизация под Китай и Baidu:** убраны блокируемые в Китае запросы к Google Fonts, добавлен CJK-стек шрифтов для `zh-Hans`, `meta keywords`, `sitemap.xml` (с `xhtml:link` для `hreflang`) и `robots.txt`.

## Структура репозитория

- `data/site.json` — конфиг сайта (`siteUrl`, профили ORCID/Google Scholar/eLIBRARY, тексты главной и интерфейса на RU / EN / ZH).
- `data/papers/*.json` — библиографические данные, ссылки на журналы, расширенные структурированные аннотации, ключевые слова и основные выводы по каждой статье. DOI указывается только если он резолвится.
- `data/press.json` — живые публикации СМИ, эфиры и телесюжеты для раздела «Пресса обо мне»: издание, заголовок, год и внешняя ссылка на RU / EN / ZH.
- `docs/preprint-to-paper-pages.md` — правила превращения авторского препринта в страницу статьи: что можно публиковать, как проверять DOI и чего нельзя делать из‑за договоров с журналами.
- `scripts/build.mjs` — генератор на стандартном Node.js (без `node_modules`), собирающий все статические HTML-страницы, страницы прессы, `citation.ris`, `sitemap.xml` и `robots.txt`.
- `styles.css`, `app.js`, `fixedsys.woff2`, `avatar.jpg`, `ru.gif`, `us.gif`, `cn.gif` — оформление и статические ассеты. Флаги взяты из репозитория StreetWorkoutSU (`frontend/web/img/flags2/`), того же набора, что показывает workout.su. Таблицы, рамки и остальные блоки страниц собираются из тех же ASCII-символов, что и верхнее меню.

## Как добавить новую статью

1. Сначала прочитайте `docs/preprint-to-paper-pages.md`. Затем создайте файл `data/papers/<год>-<slug>.json` по образцу существующих файлов в `data/papers/`: библиография журнальной публикации, `publisherUrl`, расширенная аннотация, ключевые слова и список литературы на RU / EN / ZH. Поле `doi` заполняйте только если `https://doi.org/<doi>` открывается. Полный текст, PDF и файл препринта в репозиторий не добавляйте.
2. Чтобы добавить **ORCID**, **Google Scholar**, **ResearchGate** или **eLIBRARY**, заполните соответствующие поля в `data/site.json` (`author.orcid`, `author.googleScholar` и т.д.).
3. Соберите статические файлы командой:

```bash
node scripts/build.mjs
```

4. Закоммитьте и запушьте изменения в `main` репозитория `wasd377/antonkuchumov` для обновления GitHub Pages.

## Внешний чек-лист после публикации

- Добавить `https://wasd377.github.io/antonkuchumov/sitemap.xml` в **Google Search Console** и **Bing Webmaster Tools** (ускоряет индексацию всех 3 языковых версий).
- Добавить ссылки на сайт и англоязычные страницы аннотаций в **ORCID**, **Google Scholar Profile** и **ResearchGate**.
