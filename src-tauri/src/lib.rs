use base64::{Engine as _, engine::general_purpose};
use image::{DynamicImage, ImageFormat};
use std::io::Cursor;
use std::time::Instant;

#[derive(serde::Serialize, serde::Deserialize, Clone)]
pub struct ConversionResult {
    format: String,
    size: usize,
    duration_ms: f64,
    compression_ratio: f64,
    data_url: String,
}

#[derive(serde::Serialize)]
pub struct ConversionResponse {
    original_size: usize,
    results: Vec<ConversionResult>,
}

fn convert_to_jpeg(img: &DynamicImage, original_size: usize) -> Result<ConversionResult, String> {
    let start = Instant::now();
    let mut buffer = Vec::new();
    let mut cursor = Cursor::new(&mut buffer);

    img.write_to(&mut cursor, ImageFormat::Jpeg)
        .map_err(|e| format!("JPEG conversion failed: {}", e))?;

    let duration = start.elapsed().as_secs_f64() * 1000.0;
    let size = buffer.len();
    let compression_ratio = original_size as f64 / size as f64;
    let data_url = format!("data:image/jpeg;base64,{}", general_purpose::STANDARD.encode(&buffer));

    Ok(ConversionResult {
        format: "JPEG".to_string(),
        size,
        duration_ms: duration,
        compression_ratio,
        data_url,
    })
}

fn convert_to_png(img: &DynamicImage, original_size: usize) -> Result<ConversionResult, String> {
    let start = Instant::now();
    let mut buffer = Vec::new();
    let mut cursor = Cursor::new(&mut buffer);

    img.write_to(&mut cursor, ImageFormat::Png)
        .map_err(|e| format!("PNG conversion failed: {}", e))?;

    let duration = start.elapsed().as_secs_f64() * 1000.0;
    let size = buffer.len();
    let compression_ratio = original_size as f64 / size as f64;
    let data_url = format!("data:image/png;base64,{}", general_purpose::STANDARD.encode(&buffer));

    Ok(ConversionResult {
        format: "PNG".to_string(),
        size,
        duration_ms: duration,
        compression_ratio,
        data_url,
    })
}

fn convert_to_webp(img: &DynamicImage, original_size: usize) -> Result<ConversionResult, String> {
    let start = Instant::now();

    let encoder = webp::Encoder::from_image(img)
        .map_err(|e| format!("WebP encoder creation failed: {}", e))?;

    let webp_data = encoder.encode(75.0);
    let buffer = webp_data.to_vec();

    let duration = start.elapsed().as_secs_f64() * 1000.0;
    let size = buffer.len();
    let compression_ratio = original_size as f64 / size as f64;
    let data_url = format!("data:image/webp;base64,{}", general_purpose::STANDARD.encode(&buffer));

    Ok(ConversionResult {
        format: "WebP".to_string(),
        size,
        duration_ms: duration,
        compression_ratio,
        data_url,
    })
}

fn convert_to_avif(img: &DynamicImage, original_size: usize) -> Result<ConversionResult, String> {
    let start = Instant::now();

    let rgb_img = img.to_rgb8();
    let width = rgb_img.width() as usize;
    let height = rgb_img.height() as usize;

    let img_ref = imgref::Img::new(
        rgb_img.as_raw().chunks_exact(3)
            .map(|chunk| rgb::RGB8::new(chunk[0], chunk[1], chunk[2]))
            .collect::<Vec<_>>(),
        width,
        height,
    );

    let config = ravif::Config {
        quality: 75.0,
        alpha_quality: 75.0,
        speed: 4,
        ..Default::default()
    };

    let encoded = ravif::encode_rgb(img_ref, &config)
        .map_err(|e| format!("AVIF encoding failed: {}", e))?;

    let buffer = encoded.avif_file;

    let duration = start.elapsed().as_secs_f64() * 1000.0;
    let size = buffer.len();
    let compression_ratio = original_size as f64 / size as f64;
    let data_url = format!("data:image/avif;base64,{}", general_purpose::STANDARD.encode(&buffer));

    Ok(ConversionResult {
        format: "AVIF".to_string(),
        size,
        duration_ms: duration,
        compression_ratio,
        data_url,
    })
}

// JXL support is disabled for now due to build complexity
// fn convert_to_jxl(img: &DynamicImage, original_size: usize) -> Result<ConversionResult, String> {
//     let start = Instant::now();
//
//     let rgb_img = img.to_rgb8();
//     let width = rgb_img.width();
//     let height = rgb_img.height();
//
//     let mut encoder = jpegxl_rs::encoder_builder()
//         .quality(75.0)
//         .build()
//         .map_err(|e| format!("JXL encoder creation failed: {}", e))?;
//
//     let buffer = encoder.encode(rgb_img.as_raw(), width, height)
//         .map_err(|e| format!("JXL encoding failed: {}", e))?;
//
//     let duration = start.elapsed().as_secs_f64() * 1000.0;
//     let size = buffer.len();
//     let compression_ratio = original_size as f64 / size as f64;
//     let data_url = format!("data:image/jxl;base64,{}", general_purpose::STANDARD.encode(&buffer));
//
//     Ok(ConversionResult {
//         format: "JXL".to_string(),
//         size,
//         duration_ms: duration,
//         compression_ratio,
//         data_url,
//     })
// }

#[tauri::command]
async fn convert_image(image_data: String) -> Result<ConversionResponse, String> {
    // Remove data URL prefix if present
    let base64_data = if image_data.contains("base64,") {
        image_data.split("base64,").nth(1).unwrap_or(&image_data)
    } else {
        &image_data
    };

    // Decode base64
    let image_bytes = general_purpose::STANDARD.decode(base64_data)
        .map_err(|e| format!("Failed to decode base64: {}", e))?;

    let original_size = image_bytes.len();

    // Load image
    let img = image::load_from_memory(&image_bytes)
        .map_err(|e| format!("Failed to load image: {}", e))?;

    let mut results = Vec::new();

    // Convert to all formats
    if let Ok(result) = convert_to_jpeg(&img, original_size) {
        results.push(result);
    }

    if let Ok(result) = convert_to_png(&img, original_size) {
        results.push(result);
    }

    if let Ok(result) = convert_to_webp(&img, original_size) {
        results.push(result);
    }

    if let Ok(result) = convert_to_avif(&img, original_size) {
        results.push(result);
    }

    // JXL support is disabled for now
    // if let Ok(result) = convert_to_jxl(&img, original_size) {
    //     results.push(result);
    // }

    Ok(ConversionResponse {
        original_size,
        results,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![convert_image])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
