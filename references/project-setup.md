# Создание проекта и рендер через видеокарту

## 1. Проект

```bash
npx create-video@latest --yes --blank --no-tailwind my-reel
cd my-reel
npm i three @remotion/three @react-three/fiber postprocessing n8ao zod @remotion/zod-types @remotion/google-fonts
npm i -D @types/three tsx @remotion/bundler @remotion/renderer
```

Версии всех пакетов `remotion` и `@remotion/*` должны совпадать до патча.

Скопировать из `templates/`:

- `remotion.config.ts` → в корень проекта;
- `scripts/stills.ts`, `scripts/sheet.py` → в `scripts/` (для листа нужен `pip install pillow`).

## 2. Есть ли видеокарта

| Система | Команда |
|---|---|
| Windows | `powershell -NoProfile -Command "Get-CimInstance Win32_VideoController \| Select-Object -ExpandProperty Name"` |
| Linux | `nvidia-smi -L` или `lspci \| grep -iE "vga\|3d"` |
| macOS | `system_profiler SPDisplaysDataType \| grep Chipset` |

Дискретная или встроенная карта есть почти всегда. Нет её на серверах и в контейнерах без проброса GPU.

## 3. Какой рендерер включить

| Машина | Значение `gl` |
|---|---|
| Windows или macOS с видеокартой | `angle` |
| Linux с видеокартой | `angle-egl` |
| Без видеокарты (сервер, CI, контейнер) | `swangle` — программный, медленный, но рабочий |

Настройку нужно задать **в двух местах** — это разные пути запуска, и одно не влияет на другое:

1. `remotion.config.ts` — действует на рендер из Studio и на `npx remotion render`:
   ```ts
   Config.setChromiumOpenGlRenderer("angle");
   ```
2. Скрипты на Node API (`renderStill`, `renderMedia`, `selectComposition`) конфиг не читают. Им передавать явно:
   ```ts
   chromiumOptions: { gl: "angle" }
   ```

После правки `remotion.config.ts` Studio нужно перезапустить — конфиг читается при старте. На Windows остановка фоновой оболочки не убивает сам `node`: проверить, что порт 3000 свободен, и завершить оставшийся процесс Studio этого проекта, иначе новая Studio ответит «Already running» и останется на старом конфиге.

Это ускоряет отрисовку кадров. Кодирование в MP4 — отдельная стадия; аппаратное кодирование (`--hardware-acceleration`) зависит от системы — сверяться с документацией Remotion.

## 4. Проверить, что карта реально используется

Наличие настройки ещё не значит, что кадры рисует карта. Один раз вывести имя рендерера из WebGL:

```tsx
<ThreeCanvas
  onCreated={({ gl }) => {
    const c = gl.getContext();
    const ext = c.getExtension("WEBGL_debug_renderer_info");
    console.log("GPU:", ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown");
  }}
>
```

`scripts/stills.ts` печатает логи браузера, строка `GPU:` появится в консоли. В ней должно быть имя видеокарты (NVIDIA, AMD, Intel, Apple). `SwiftShader` или `llvmpipe` означают программный рендер.

`npx remotion gpu` на части машин падает с `net::ERR_FAILED at chrome://gpu` — тогда пользоваться способом выше.

## 5. Параллельность

Каждая вкладка рендера держит свою копию сцены в видеопамяти. Тяжёлая 3D-сцена на карте с 4 ГБ: `Config.setConcurrency(2)`. Признаки нехватки памяти — чёрные кадры, пропавшие текстуры, вылет рендера.

## 6. Детерминизм

- Вся анимация — функция от `useCurrentFrame()`. Никаких `Date.now()`, `Math.random()` без сида, `requestAnimationFrame`, `useFrame` из react-three-fiber для анимации.
- Асинхронные данные (JSON города, текстуры) держать через `delayRender` / `continueRender`.
- Шейдерам задавать `customProgramCacheKey` и менять ключ при каждой правке GLSL (`"road-v12"`), иначе в Studio остаётся старая программа.

## 7. Запуск и сдача

```bash
npx remotion studio --no-open     # адрес сообщить автору, браузер не открывать
npx tsc --noEmit -p .             # перед каждым отчётом
```

Рендер — только по прямой просьбе:

```bash
npx remotion render Main-Reel out/reel.mp4
```
