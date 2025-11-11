# Photo Converter

A modern desktop application built with Tauri and React that converts images to multiple formats and provides detailed performance metrics.

## Features

- **Multiple Format Support**: Convert images to JPEG, PNG, WebP, and AVIF formats
- **Performance Metrics**: View compression ratios, file sizes, and conversion times for each format
- **Modern UI**: Built with Shadcn UI and Tailwind CSS for a clean, responsive interface
- **Cross-Platform**: Available for Windows, macOS, and Linux
- **Fast & Lightweight**: Built with Rust backend for optimal performance

## Supported Formats

### Input Formats
- PNG
- JPEG
- WebP

### Output Formats
- JPEG
- PNG
- WebP
- AVIF

## Development

### Prerequisites

- [Node.js](https://nodejs.org/) (v20 or higher)
- [Rust](https://www.rust-lang.org/) (latest stable)
- Platform-specific dependencies:
  - **Linux**: `webkit2gtk`, `libappindicator3`, `librsvg2`, `patchelf`, `libasound2`, `nasm`
  - **macOS**: Xcode Command Line Tools
  - **Windows**: WebView2 (usually pre-installed on Windows 11)

### Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/your-repo/PhotoConverter.git
   cd PhotoConverter
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run in development mode:
   ```bash
   npm run tauri dev
   ```

### Building

Build the application for your platform:

```bash
npm run tauri build
```

The built application will be available in `src-tauri/target/release/bundle/`.

## CI/CD

This project uses GitHub Actions for automated builds and releases. When you push to the `main` branch, the workflow will:

1. Build the application for Windows, macOS (both Intel and Apple Silicon), and Linux
2. Create a new release on GitHub
3. Upload the built applications as release assets

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Shadcn UI, Tailwind CSS
- **Backend**: Rust, Tauri
- **Image Processing**:
  - `image` crate for JPEG and PNG
  - `webp` crate for WebP encoding
  - `ravif` crate for AVIF encoding

## License

This project is open source and available under the MIT License.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
