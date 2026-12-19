# Антон Кучумов (WasD) — Homepage & Scientific Publications

Трёхъязычная (RU / EN / ZH-Hans) статическая визитка и каталог научных публикаций Антона Кучумова в классическом ASCII-стиле **SoGamed**. Сайт публикуется на GitHub Pages как чистый статический HTML + CSS + JS без фронтенд-фреймворков и внешних зависимостей.

## Возможности для международной индексации

- **Статические языковые версии без JS-перевода:** главная страница (`/`, `/en/`, `/zh/`), каталог публикаций (`/papers/`, `/en/papers/`, `/zh/papers/`) и отдельные страницы каждой статьи (`/papers/<slug>/`, `/en/papers/<slug>/`, `/zh/papers/<slug>/`) со взаимными тегами `hreflang` (`ru`, `en`, `zh-Hans`, `x-default`) и `canonical`.
- **Академические метаданные:** Highwire Press (`citation_title`, `citation_author`, `citation_journal_title`, `citation_publication_date`, `citation_issn`, `citation_doi`, `citation_pdf_url` при наличии PDF и др.), Dublin Core (`DC.*`) и Schema.org JSON-LD (`Person`, `CollectionPage`, `ScholarlyArticle` со связями `translationOfWork` / `workTranslation`).
- **Инструменты цитирования:** готовый блок **Cite this paper** на каждой странице статьи — копирование в один клик в форматах **APA**, **BibTeX**, **RIS**, **ГОСТ** и скачивание файла `citation.ris` для Zotero / Mendeley / EndNote.
- **Оптимизация под Китай и Baidu:** убраны блокируемые в Китае запросы к Google Fonts, добавлен CJK-стек шрифтов для `zh-Hans`, `meta keywords`, `sitemap.xml` (с `xhtml:link` для `hreflang`) и `robots.txt`.

## Структура репозитория

- `data/site.json` — конфиг сайта (`siteUrl`, профили ORCID/Google Scholar/eLIBRARY, тексты главной и интерфейса на RU / EN / ZH).
- `data/papers/*.json` — метаданные, структурированные аннотации, полные тексты/обзоры и списки литературы по каждой статье.
- `scripts/build.mjs` — генератор на стандартном Node.js (без `node_modules`), собирающий все статические HTML-страницы, `citation.ris`, `sitemap.xml` и `robots.txt`.
- `styles.css`, `app.js`, `fixedsys.woff2`, `avatar.jpg`, `ru.gif` — оформление и статические ассеты.

## Как добавить новую статью, полный текст или PDF

1. Создайте файл `data/papers/<год>-<slug>.json` по образцу существующих файлов в `data/papers/` (или дополните существующий JSON).
2. Чтобы подключить **полный текст перевода**, заполните массив `sections` внутри `content.ru` / `content.en` / `content.zh` и переключите `"fullTextMode": "full"`.
3. Чтобы подключить **PDF** (оригинал и/или переводы), положите файлы в `papers/<slug>/` (например, `papers/<slug>/paper-ru.pdf`, `paper-en.pdf`, `paper-zh.pdf`) и укажите имена файлов в поле `"pdfs"` в JSON. Генератор автоматически проверит наличие файла на диске и добавит `<meta name="citation_pdf_url">`, `encoding` в JSON-LD, ссылку в `sitemap.xml` и кнопку скачивания.
4. Чтобы добавить **ORCID**, **Google Scholar**, **ResearchGate** или **eLIBRARY**, заполните соответствующие поля в `data/site.json` (`author.orcid`, `author.googleScholar` и т.д.).
5. Соберите статические файлы командой:

```bash
node scripts/build.mjs
```

6. Закоммитьте и запушьте изменения в `main` репозитория `wasd377/antonkuchumov` для обновления GitHub Pages.

## Внешний чек-лист после публикации

- Добавить `https://wasd377.github.io/antonkuchumov/sitemap.xml` в **Google Search Console** и **Bing Webmaster Tools** (ускоряет первичную индексацию всех 3 языковых версий).
- Добавить ссылки на сайт и англоязычные страницы статей в **ORCID**, **Google Scholar Profile** и **ResearchGate**.
- При желании получить бесплатные международные DOI для англоязычных и китайских переводов (авторских препринтов) через **Zenodo** или **SportRxiv** и вписать полученные DOI в `data/papers/*.json`.
