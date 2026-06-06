import { ActivityIndicator, FlatList, Image, View } from "react-native";
import { ImageUploader } from "@/features/images/ui/image-uploader";
import { useImages } from "@/features/images/model/use-images";
import { Card, CardContent } from "@/shared/ui/card";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";

export function ImagesScreen() {
  const { images, loading, refresh } = useImages();

  return (
    <Screen>
      <View className="flex-1 gap-4">
        <View className="gap-1">
          <Text variant="h3">Images</Text>
          <Text variant="muted">Upload images to Cloudflare R2 and store metadata in Neon.</Text>
        </View>
        <ImageUploader onUploaded={refresh} />
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator />
          </View>
        ) : (
          <FlatList
            data={images}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-6"
            ListEmptyComponent={
              <Card>
                <CardContent>
                  <Text variant="muted" className="text-center">No images yet.</Text>
                </CardContent>
              </Card>
            }
            renderItem={({ item }) => (
              <Card>
                <CardContent className="gap-3">
                  {item.url ? <Image source={{ uri: item.url }} className="h-48 w-full rounded-md bg-muted" resizeMode="cover" /> : null}
                  <View>
                    <Text variant="large">{item.mimeType}</Text>
                    <Text variant="muted">{Math.round(item.size / 1024)} KB</Text>
                  </View>
                </CardContent>
              </Card>
            )}
          />
        )}
      </View>
    </Screen>
  );
}
