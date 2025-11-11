import { useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload, Image as ImageIcon, Download } from "lucide-react";

interface ConversionResult {
  format: string;
  size: number;
  duration_ms: number;
  compression_ratio: number;
  data_url: string;
}

interface ConversionResponse {
  original_size: number;
  results: ConversionResult[];
}

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [results, setResults] = useState<ConversionResponse | null>(null);
  const [progress, setProgress] = useState(0);

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        setSelectedFile(file);
        setResults(null);

        const reader = new FileReader();
        reader.onload = (e) => {
          setPreview(e.target?.result as string);
        };
        reader.readAsDataURL(file);
      }
    },
    []
  );

  const handleConvert = async () => {
    if (!selectedFile || !preview) return;

    setIsConverting(true);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const response = await invoke<ConversionResponse>("convert_image", {
        imageData: preview,
      });

      clearInterval(progressInterval);
      setProgress(100);
      setResults(response);
    } catch (error) {
      console.error("Conversion error:", error);
      alert(`Error converting image: ${error}`);
    } finally {
      setIsConverting(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const downloadImage = (dataUrl: string, format: string) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `converted.${format.toLowerCase()}`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">
              Photo Converter
            </h1>
            <p className="text-muted-foreground">
              Convert images to multiple formats and compare their compression
              performance
            </p>
          </div>

          {/* Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Upload Image
              </CardTitle>
              <CardDescription>
                Select a PNG, JPEG, or WebP image to convert
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload">
                  <Button asChild variant="outline">
                    <span className="cursor-pointer">
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Choose File
                    </span>
                  </Button>
                </label>
                {selectedFile && (
                  <span className="text-sm text-muted-foreground">
                    {selectedFile.name} ({formatBytes(selectedFile.size)})
                  </span>
                )}
              </div>

              {preview && (
                <div className="space-y-4">
                  <div className="relative w-full max-w-md mx-auto aspect-video bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden">
                    <img
                      src={preview}
                      alt="Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex justify-center">
                    <Button
                      onClick={handleConvert}
                      disabled={isConverting}
                      size="lg"
                    >
                      {isConverting ? "Converting..." : "Convert Image"}
                    </Button>
                  </div>
                  {isConverting && progress > 0 && (
                    <Progress value={progress} className="w-full" />
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Results Section */}
          {results && (
            <Card>
              <CardHeader>
                <CardTitle>Conversion Results</CardTitle>
                <CardDescription>
                  Original size: {formatBytes(results.original_size)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.results.map((result) => (
                    <Card key={result.format} className="overflow-hidden">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">
                          {result.format}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="relative w-full aspect-video bg-slate-100 dark:bg-slate-800 rounded overflow-hidden">
                          <img
                            src={result.data_url}
                            alt={`${result.format} preview`}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Size:
                            </span>
                            <span className="font-medium">
                              {formatBytes(result.size)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Compression:
                            </span>
                            <span className="font-medium">
                              {result.compression_ratio.toFixed(2)}x
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Time:
                            </span>
                            <span className="font-medium">
                              {result.duration_ms.toFixed(2)}ms
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          onClick={() =>
                            downloadImage(result.data_url, result.format)
                          }
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
