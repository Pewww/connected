import { useState } from "react";
import { ActivityIndicator, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Upload } from "lucide-react-native";
import { uploadImage } from "@/features/images/model/image-api";
import { CONNECTED_COLORS } from "@/shared/lib/theme";
import { Button } from "@/shared/ui/button";
import { Text } from "@/shared/ui/text";

interface ImageUploaderProps {
  onUploaded: () => void;
}

export function ImageUploader({ onUploaded }: ImageUploaderProps) {
  const [loading, setLoading] = useState(false);

  async function pickAndUpload() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Photo library permission is required.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9
    });

    if (result.canceled) return;

    const asset = result.assets[0];
    if (!asset) return;

    setLoading(true);
    try {
      await uploadImage({
        uri: asset.uri,
        fileName: asset.fileName ?? "upload.jpg",
        mimeType: asset.mimeType ?? "image/jpeg"
      });
      onUploaded();
    } catch (error) {
      Alert.alert("Upload failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button disabled={loading} onPress={pickAndUpload}>
      {loading ? <ActivityIndicator color={CONNECTED_COLORS.primaryForeground} /> : <Upload color={CONNECTED_COLORS.primaryForeground} size={18} />}
      <Text>Add moment</Text>
    </Button>
  );
}
