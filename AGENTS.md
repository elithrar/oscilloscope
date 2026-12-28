# Using Oscilloscope

- Use the app's package manager and the [GitHub install example](README.md#install). Check [package.json](package.json) for peer dependencies and exported paths.
- Use Kumo components directly. Load the stylesheet once at the app entry point. If the app already loads Kumo's CSS, import only the theme after it.
- Apply the theme to `<html>` so menus and dialogs outside the app root inherit it. Check an open menu in each color mode.
