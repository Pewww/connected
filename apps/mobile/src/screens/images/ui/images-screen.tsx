import { ActivityIndicator, FlatList, Image, View } from "react-native";
import { ImageUploader } from "@/features/images/ui/image-uploader";
import { useImages } from "@/features/images/model/use-images";
import { Card, CardContent } from "@/shared/ui/card";
import { RelationshipPill, SoftPanel, StatusLabel } from "@/shared/ui/foundation";
import { Screen } from "@/shared/ui/screen";
import { Text } from "@/shared/ui/text";
import { CONNECTED_COLORS } from "@/shared/lib/theme";

export function ImagesScreen() {
  const { images, loading, refresh } = useImages();

  return (
    <Screen>
      <View className="flex-1 gap-4">
        <View className="gap-3">
          <StatusLabel tone="blue">Moments</StatusLabel>
          <Text variant="title">The small things you keep.</Text>
          <Text variant="body" className="text-muted-foreground">
            Save snapshots for shared plans, rituals, and reminders.
          </Text>
        </View>
        <ImageUploader onUploaded={refresh} />
        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={CONNECTED_COLORS.clay} />
          </View>
        ) : (
          <FlatList
            data={images}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-6"
            ListEmptyComponent={
              <SoftPanel className="gap-2">
                <RelationshipPill label="First memory" tone="sage" />
                <Text variant="section">Nothing saved yet</Text>
                <Text variant="body" className="text-muted-foreground">
                  Add a photo when something is worth remembering together.
                </Text>
              </SoftPanel>
            }
            renderItem={({ item }) => (
              <Card>
                <CardContent className="gap-3">
                  {item.url ? <Image source={{ uri: item.url }} className="h-48 w-full rounded-2xl bg-muted" resizeMode="cover" /> : null}
                  <View className="gap-1">
                    <RelationshipPill label="Shared" tone="clay" />
                    <Text variant="section">{item.mimeType}</Text>
                    <Text variant="caption">{Math.round(item.size / 1024)} KB</Text>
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
