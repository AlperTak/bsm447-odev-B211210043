import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSavedAgents } from '../SavedAgentsContext';

// API açıklamalarındaki <debufffred>...</debufffred> gibi etiketleri temizler.
// <br> ve <br/> satır sonuna çevrilir; etiket arasındaki metin ve mevcut satır sonları korunur.
function cleanDescription(text) {
  if (typeof text !== 'string' || !text) {
    return '';
  }
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-zA-Z][^<>]*>/g, '')
    .replace(/<\/>/g, '');
}

export default function AgentDetailScreen({ route }) {
  const agent = route.params?.agent;
  const { isSaved, saveAgent, removeAgent } = useSavedAgents();

  if (!agent) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.emptyText}>Ajan bilgisi bulunamadı</Text>
      </View>
    );
  }

  const abilities = (agent.abilities || []).filter((a) => a.displayName);
  const saved = isSaved(agent.uuid);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.hero}>
        <Image
          source={{ uri: agent.displayIcon }}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <Text style={styles.name}>{agent.displayName}</Text>
        {agent.role ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{agent.role.displayName}</Text>
          </View>
        ) : null}
        <TouchableOpacity
          style={[styles.saveButton, saved && styles.saveButtonSaved]}
          activeOpacity={0.8}
          onPress={() =>
            saved ? removeAgent(agent.uuid) : saveAgent(agent)
          }
        >
          <Text style={[styles.saveText, saved && styles.saveTextSaved]}>
            {saved ? 'Kaydedilenlerden çıkar' : 'Kaydet'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Yetenekler</Text>
      {abilities.map((ability, index) => (
        <View key={ability.slot || String(index)} style={styles.abilityCard}>
          {ability.displayIcon ? (
            <Image
              source={{ uri: ability.displayIcon }}
              style={styles.abilityIcon}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.abilityIcon} />
          )}
          <View style={styles.abilityText}>
            <Text style={styles.abilityName}>{ability.displayName}</Text>
            {cleanDescription(ability.description) ? (
              <Text style={styles.abilityDescription}>
                {cleanDescription(ability.description)}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1923',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#9fb0bf',
    fontSize: 16,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  heroImage: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#2a3643',
  },
  name: {
    color: '#ece8e1',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 16,
  },
  badge: {
    backgroundColor: '#ff4655',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 10,
  },
  badgeText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  saveButton: {
    backgroundColor: '#ff4655',
    borderWidth: 1,
    borderColor: '#ff4655',
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 18,
  },
  saveButtonSaved: {
    backgroundColor: 'transparent',
  },
  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  saveTextSaved: {
    color: '#ff4655',
  },
  sectionTitle: {
    color: '#ece8e1',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
  },
  abilityCard: {
    flexDirection: 'row',
    backgroundColor: '#1b2733',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  abilityIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#2a3643',
  },
  abilityText: {
    flex: 1,
    marginLeft: 12,
  },
  abilityName: {
    color: '#ece8e1',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  abilityDescription: {
    color: '#9fb0bf',
    fontSize: 14,
    lineHeight: 20,
  },
});
