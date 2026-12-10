import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSavedAgents } from '../SavedAgentsContext';

export default function SavedScreen({ navigation }) {
  const { savedAgents } = useSavedAgents();

  if (savedAgents.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.emptyText}>Henüz kaydedilmiş ajan yok</Text>
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={() => navigation.navigate('AjanDetay', { agent: item })}
    >
      <Image
        source={{ uri: item.displayIcon }}
        style={styles.icon}
        resizeMode="cover"
      />
      <Text style={styles.name} numberOfLines={1}>
        {item.displayName}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={savedAgents}
        keyExtractor={(item) => item.uuid}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1923',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    color: '#9fb0bf',
    fontSize: 16,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
  },
  separator: {
    height: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b2733',
    borderRadius: 12,
    padding: 10,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2a3643',
  },
  name: {
    flex: 1,
    color: '#ece8e1',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 14,
  },
});
