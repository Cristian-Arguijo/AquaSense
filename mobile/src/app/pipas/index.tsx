import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SlidersHorizontal, Truck } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Caption, EmptyState, Heading, PrimaryButton, SecondaryButton, usePalette } from '@/components/ui/Base';
import { ProviderCard } from '@/components/pipas/PipaComponents';
import { AdSponsoredCard } from '@/components/ads/AdSponsoredCard';
import { pipasService } from '@/services/pipas/pipasService';
import type { Provider, ProviderFilters } from '@/types/pipa';
import { useSensor } from '@/context/SensorContext';

export default function ProvidersScreen() {
  const p=usePalette(); const {tank}=useSensor(); const [providers,setProviders]=useState<Provider[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [filters,setFilters]=useState<ProviderFilters>({});
  const load=useCallback(async()=>{setLoading(true);setError('');try{setProviders(await pipasService.listProviders({...filters,zone:tank?.zone||undefined}));}catch(e){setError(e instanceof Error?e.message:'No se pudo cargar la lista.');}finally{setLoading(false);}},[filters,tank]);
  useEffect(()=>{const timer=setTimeout(()=>void load(),0);return()=>clearTimeout(timer);},[load]);
  const cycleFilter=(key:'availableOnly'|'minRating'|'minCapacity')=>setFilters((current)=>key==='availableOnly'?{...current,availableOnly:!current.availableOnly}:key==='minRating'?{...current,minRating:current.minRating?undefined:4}:{...current,minCapacity:current.minCapacity?undefined:3000});
  return <Screen>
    <View style={{flexDirection:'row',alignItems:'center',gap:10}}><Truck size={24} color={p.accent}/><View style={{flex:1}}><Heading>Pipas de agua</Heading><Caption>Proveedores disponibles en tu zona</Caption></View><Pressable onPress={()=>router.push('/pipas/history')}><Text style={{fontWeight:'700',color:p.accent}}>Mis pedidos</Text></Pressable></View>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}><SlidersHorizontal size={16} color={p.textMuted}/>{[['Capacidad', 'minCapacity'],['Disponibles','availableOnly'],['4+ estrellas','minRating']].map(([label,key])=><Pressable key={key} onPress={()=>cycleFilter(key as 'availableOnly'|'minRating'|'minCapacity')} style={{paddingHorizontal:10,paddingVertical:8,borderRadius:12,backgroundColor:(filters as Record<string,unknown>)[key]?p.accent:p.surfaceMuted}}><Text style={{fontSize:11,color:(filters as Record<string,unknown>)[key]?'white':p.textPrimary}}>{label}</Text></Pressable>)}</View>
    {loading?<Caption>Cargando proveedores…</Caption>:error?<View style={{gap:12}}><Text style={{color:'#B91C1C'}}>{error}</Text><PrimaryButton label="Reintentar" onPress={()=>void load()}/></View>:providers.length===0?<View style={{gap:12,alignItems:'center'}}><EmptyState icon={<Truck size={24} color={p.accent}/>} title="No hay proveedores disponibles en tu zona por ahora" description="Prueba más tarde o cambia los filtros." actionLabel="Limpiar filtros" onAction={()=>setFilters({})}/></View>:providers.map((provider,index)=><React.Fragment key={provider.id}><ProviderCard provider={provider} onRequest={()=>router.push({pathname:'/pipas/new-request',params:{providerId:provider.id}})}/>{index===1&&<AdSponsoredCard/>}</React.Fragment>)}
    {providers.length>0&&providers.length<2&&<AdSponsoredCard/>}
    {__DEV__&&<View style={{gap:6,borderTopWidth:1,borderColor:p.border,paddingTop:10}}><Caption>Herramientas de prueba</Caption><View style={{flexDirection:'row',gap:6}}><SecondaryButton label="Lista vacía" onPress={()=>{pipasService.setScenario('empty');void load();}} style={{flex:1}}/><SecondaryButton label="Error de red" onPress={()=>{pipasService.setScenario('error');void load();}} style={{flex:1}}/><SecondaryButton label="Normal" onPress={()=>{pipasService.setScenario('normal');void load();}} style={{flex:1}}/></View></View>}
  </Screen>;
}
