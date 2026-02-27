import React, { useState } from 'react';
import {
  View, Text, Modal, StyleSheet, TouchableOpacity, ScrollView, Alert,
} from 'react-native';
import { apiClient } from '../app/providers';

const PLANS = [
  { key: 'monthly', label: '月付' },
  { key: 'quarterly', label: '季付' },
  { key: 'yearly', label: '年付' },
];
const PAYMENT_METHODS = [
  { key: 'wechat', label: '微信支付', icon: '💬', color: '#07C160' },
  { key: 'alipay', label: '支付宝', icon: '🔵', color: '#1677FF' },
  { key: 'apple', label: 'Apple Pay', icon: '🍎', color: '#000' },
];

interface PricingModalProps {
  pricing: any;
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PricingModal({ pricing, visible, onClose, onSuccess }: PricingModalProps) {
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const [selectedPayment, setSelectedPayment] = useState('wechat');
  const [loading, setLoading] = useState(false);

  if (!pricing) return null;

  const displayPrice = (cents: number) => (cents / 100).toFixed(2);

  const currentPlan = pricing.plans?.find((p: any) => p.cycle === selectedPlan) || pricing.plans?.[0];

  const handlePay = async () => {
    if (!currentPlan) return;
    setLoading(true);
    try {
      await apiClient.createOrder({
        agentId: pricing.agentId,
        billingCycle: selectedPlan,
        paymentMethod: selectedPayment,
      });
      Alert.alert('支付成功', '订阅已生效', [{ text: '好的', onPress: onSuccess }]);
    } catch (e: any) {
      Alert.alert('支付失败', e.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleTrial = async () => {
    setLoading(true);
    try {
      await apiClient.startTrial(pricing.agentId);
      Alert.alert('试用已开启', `${pricing.trialDays} 天免费试用`, [{ text: '好的', onPress: onSuccess }]);
    } catch (e: any) {
      Alert.alert('操作失败', e.message || '请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={s.overlay}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>订阅方案</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={s.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* 计划选择 */}
            <Text style={s.sectionLabel}>选择计划</Text>
            <View style={s.plans}>
              {PLANS.map((plan) => {
                const p = pricing.plans?.find((pp: any) => pp.cycle === plan.key);
                if (!p) return null;
                const active = selectedPlan === plan.key;
                return (
                  <TouchableOpacity
                    key={plan.key}
                    style={[s.planCard, active && s.planCardActive]}
                    onPress={() => setSelectedPlan(plan.key)}
                  >
                    <Text style={[s.planLabel, active && s.planLabelActive]}>{plan.label}</Text>
                    <Text style={[s.planPrice, active && s.planPriceActive]}>¥{displayPrice(p.price)}</Text>
                    {p.originalPrice > p.price && (
                      <Text style={s.planOriginal}>¥{displayPrice(p.originalPrice)}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 支付方式 */}
            <Text style={s.sectionLabel}>支付方式</Text>
            {PAYMENT_METHODS.map((m) => {
              const active = selectedPayment === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  style={[s.paymentRow, active && s.paymentRowActive]}
                  onPress={() => setSelectedPayment(m.key)}
                >
                  <Text style={s.paymentIcon}>{m.icon}</Text>
                  <Text style={s.paymentLabel}>{m.label}</Text>
                  {active && <View style={[s.checkDot, { backgroundColor: m.color }]}><Text style={s.checkMark}>✓</Text></View>}
                </TouchableOpacity>
              );
            })}

            {/* 操作按钮 */}
            <TouchableOpacity style={s.payBtn} onPress={handlePay} disabled={loading}>
              <Text style={s.payBtnText}>
                {loading ? '处理中...' : `立即支付 ¥${currentPlan ? displayPrice(currentPlan.price) : ''}`}
              </Text>
            </TouchableOpacity>

            {pricing.trialDays > 0 && (
              <TouchableOpacity style={s.trialBtn} onPress={handleTrial} disabled={loading}>
                <Text style={s.trialBtnText}>免费试用 {pricing.trialDays} 天</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%', paddingBottom: 34 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 8 },
  title: { fontSize: 18, fontWeight: '700', color: '#1D1D1F' },
  closeBtn: { fontSize: 18, color: '#86868B', padding: 4 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: '#86868B', marginTop: 16, marginBottom: 10, paddingHorizontal: 20 },
  plans: { flexDirection: 'row', gap: 10, paddingHorizontal: 20 },
  planCard: {
    flex: 1, padding: 14, borderRadius: 12, borderWidth: 1.5,
    borderColor: '#E8E8ED', alignItems: 'center',
  },
  planCardActive: { borderColor: '#4F46E5', backgroundColor: '#F5F3FF' },
  planLabel: { fontSize: 13, fontWeight: '500', color: '#86868B' },
  planLabelActive: { color: '#4F46E5' },
  planPrice: { fontSize: 20, fontWeight: '700', color: '#1D1D1F', marginTop: 4 },
  planPriceActive: { color: '#4F46E5' },
  planOriginal: { fontSize: 12, color: '#AEAEB2', textDecorationLine: 'line-through', marginTop: 2 },
  paymentRow: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: 20,
    padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#F2F2F7',
    marginBottom: 8,
  },
  paymentRowActive: { borderColor: '#4F46E5', backgroundColor: '#FAFAFE' },
  paymentIcon: { fontSize: 18, marginRight: 10 },
  paymentLabel: { flex: 1, fontSize: 15, color: '#1D1D1F' },
  checkDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#FFF', fontSize: 11 },
  payBtn: {
    marginHorizontal: 20, marginTop: 20, backgroundColor: '#4F46E5',
    borderRadius: 12, paddingVertical: 14, alignItems: 'center',
  },
  payBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  trialBtn: {
    marginHorizontal: 20, marginTop: 10, borderRadius: 10,
    borderWidth: 1.5, borderColor: '#E8E8ED', paddingVertical: 12, alignItems: 'center',
  },
  trialBtnText: { fontSize: 13, fontWeight: '500', color: '#86868B' },
});
