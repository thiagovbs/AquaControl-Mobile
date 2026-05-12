import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, FlatList, 
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform 
} from 'react-native';
import api from '../services/api';

export default function Leitura() {
  const [unidades, setUnidades] = useState([]);
  const [busca, setBusca] = useState('');
  const [unidadeSelecionada, setUnidadeSelecionada] = useState(null);
  
  const [leituraAtual, setLeituraAtual] = useState('');
  const [loading, setLoading] = useState(false);
  const [buscandoUnidades, setBuscandoUnidades] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  // Carrega as unidades ao abrir a tela
  useEffect(() => {
    fetchUnidades();
  }, []);

  const fetchUnidades = async () => {
    try {
      const response = await api.get('/api/unidades');
      setUnidades(response.data);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível carregar as unidades');
    } finally {
      setBuscandoUnidades(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true); 
    await fetchUnidades(); 
    setRefreshing(false); 
  };

  const handleSalvarLeitura = async () => {
    if (!leituraAtual || parseFloat(leituraAtual) <= 0) {
      Alert.alert('Atenção', 'Digite um valor de leitura válido');
      return;
    }

    // Validação básica: Leitura atual não pode ser menor que a anterior
    const anterior = unidadeSelecionada.ultimaLeitura || 0;
    if (parseFloat(leituraAtual) < anterior) {
      Alert.alert('Erro', 'A leitura atual não pode ser menor que a anterior');
      return;
    }

    setLoading(true);
    try {
      await api.post('/api/leituras', {
        unidadeId: unidadeSelecionada.id,
        mesReferencia: new Date().getMonth() + 1,
        anoReferencia: new Date().getFullYear(),
        leituraAnterior: anterior,
        leituraAtual: parseFloat(leituraAtual),
        valorTotal: 0, // O administrador define o valor/tarifa na Web depois
        dataVencimento: new Date(new Date().setMonth(new Date().getMonth() + 1)), // Vencimento mês que vem
        statusPagamento: 'PENDENTE'
      });

      Alert.alert('Sucesso', `Leitura do Apto ${unidadeSelecionada.numero} registrada!`);
      setUnidadeSelecionada(null);
      setLeituraAtual('');
      fetchUnidades(); // Atualiza a lista
    } catch (error) {
      Alert.alert('Erro', 'Falha ao salvar no servidor');
    } finally {
      setLoading(false);
    }
  };

  const unidadesFiltradas = unidades.filter(u => 
    u.numero.toString().includes(busca) || (u.bloco && u.bloco.toLowerCase().includes(busca.toLowerCase()))
  );

  if (unidadeSelecionada) {
    return (
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.formCard}>
          <TouchableOpacity onPress={() => setUnidadeSelecionada(null)}>
            <Text style={styles.backLink}>← Voltar para a lista</Text>
          </TouchableOpacity>
          
          <Text style={styles.formTitle}>Registrar Consumo</Text>
          <Text style={styles.unitInfo}>Apartamento {unidadeSelecionada.numero} {unidadeSelecionada.bloco && `- Bloco ${unidadeSelecionada.bloco}`}</Text>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Leitura Anterior:</Text>
            <Text style={styles.infoValue}>{unidadeSelecionada.ultimaLeitura || 0} m³</Text>
          </View>

          <Text style={styles.label}>Leitura Atual no Hidrômetro (m³)</Text>
          <TextInput
            style={styles.inputBig}
            placeholder="00000.00"
            keyboardType="numeric"
            value={leituraAtual}
            onChangeText={setLeituraAtual}
            autoFocus
          />

          <TouchableOpacity 
            style={styles.saveButton} 
            onPress={handleSalvarLeitura}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveButtonText}>Confirmar Leitura</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Lançar Leituras</Text>
      
      <TextInput
        style={styles.searchBar}
        placeholder="Buscar por apartamento ou bloco..."
        value={busca}
        onChangeText={setBusca}
      />

      {buscandoUnidades ? (
        <ActivityIndicator size="large" color="#2563EB" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={unidadesFiltradas}
          keyExtractor={item => item.id.toString()}
          refreshing={refreshing}
          onRefresh={onRefresh}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.unitCard}
              onPress={() => setUnidadeSelecionada(item)}
            >
              <View>
                <Text style={styles.unitNumber}>Apto {item.numero}</Text>
                <Text style={styles.unitSub}>{item.bloco ? `Bloco ${item.bloco}` : 'Bloco Único'}</Text>
              </View>
              <Text style={styles.selectArrow}>→</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 20 },
  searchBar: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, marginBottom: 20, borderWidth: 1, borderColor: '#E5E7EB' },
  unitCard: { 
    backgroundColor: '#FFF', padding: 20, borderRadius: 12, marginBottom: 12, 
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4
  },
  unitNumber: { fontSize: 18, fontWeight: 'bold', color: '#1F2937' },
  unitSub: { color: '#6B7280', fontSize: 14 },
  selectArrow: { fontSize: 20, color: '#2563EB', fontWeight: 'bold' },
  
  formCard: { backgroundColor: '#FFF', padding: 25, borderRadius: 20, elevation: 5 },
  backLink: { color: '#2563EB', marginBottom: 20, fontWeight: '600' },
  formTitle: { fontSize: 22, fontWeight: 'bold', color: '#111827', marginBottom: 5 },
  unitInfo: { fontSize: 16, color: '#4B5563', marginBottom: 25 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, padding: 10, backgroundColor: '#EFF6FF', borderRadius: 8 },
  infoLabel: { color: '#1E40AF', fontWeight: '600' },
  infoValue: { color: '#1E40AF', fontWeight: 'bold' },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  inputBig: { borderBottomWidth: 2, borderBottomColor: '#2563EB', fontSize: 32, paddingVertical: 10, marginBottom: 30, textAlign: 'center', fontWeight: 'bold' },
  saveButton: { backgroundColor: '#059669', padding: 18, borderRadius: 12, alignItems: 'center' },
  saveButtonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' }
});