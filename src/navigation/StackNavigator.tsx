import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LoginScreen from "../screens/LoginScreen";
import DashboardScreen from "../screens/DashboardScreen";
import GeneralExpenditureScreen from "../screens/GeneralExpenditureScreen";

import SVIForm from "../screens/FormScreens/SVIForm";
import BankAccountForm from "../screens/FormScreens/BankAccountForm";
import ItemExpenditureNotice from "../screens/FormScreens/ItemExpenditureNotice";
import MRRKMLForm from "../screens/FormScreens/MRRKMLForm";
import BlastingForm from "../screens/FormScreens/BlastingForm";
import MembersForm from "../screens/FormScreens/MembersForm";
import LabourForm from "../screens/FormScreens/LabourForm";

import MaterialDispatchScreen from "../screens/MaterialDispatchScreen";
import MaterialSVIForm from "../screens/FormScreens/MaterialSVIForm";
import MaterialMRRForm from "../screens/FormScreens/MaterialMRRForm";

import PODispatchScreen from "../screens/PODispatchScreen";
import OblapuramForm from "../screens/FormScreens/OblapuramForm";
import OBLABTScreen from "../screens/OBLABTScreen";
import OBLPaymentScreen from "../screens/OBLPaymentScreen";

// ✅ NEW: Pending list + edit
import OBLPendingListScreen from "../screens/OBLPendingListScreen";
import OBLPendingEditScreen from "../screens/OBLPendingEditScreen";

// Optional future screens (keep if you have files)
import KMLForm from "../screens/FormScreens/KMLForm";
import PriceForm from "../screens/FormScreens/PriceForm";
import KMLABTForm from "../screens/FormScreens/KMLABTForm";
import RoyaltyForm from "../screens/FormScreens/RoyaltyForm";

// ✅ If you have a type for the pending item in appsScriptApi, import and use it here.
// Otherwise keep it as `any` for now.
import type { OblPendingItem } from "../services/appsScriptApi";

export type AppStackParamList = {
  Login: undefined;
  Dashboard: undefined;

  GeneralExpenditure: undefined;
  SVIForm: undefined;
  BankAccountForm: undefined;
  ItemExpenditureNotice: undefined;
  MRRKMLForm: undefined;
  BlastingForm: undefined;
  MembersForm: undefined;
  LabourForm: undefined;

  MaterialDispatch: undefined;
  MaterialSVIForm: undefined;
  MaterialMRRForm: undefined;

  PODISPATCH: undefined;
  OblapuramForm: undefined;
  OBLABT: undefined;
  OBLPayments: undefined;

  // ✅ NEW
  OBLPendingList: undefined;
  OBLPendingEdit: { item: OblPendingItem } | { item: any };

  // Optional future
  KMLForm: undefined;
  PriceForm: undefined;
  KMLABTForm: undefined;
  RoyaltyForm: undefined;
};

const Stack = createNativeStackNavigator<AppStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Dashboard" component={DashboardScreen} />

      <Stack.Screen name="GeneralExpenditure" component={GeneralExpenditureScreen} />
      <Stack.Screen name="SVIForm" component={SVIForm} />
      <Stack.Screen name="BankAccountForm" component={BankAccountForm} />
      <Stack.Screen name="ItemExpenditureNotice" component={ItemExpenditureNotice} />
      <Stack.Screen name="MRRKMLForm" component={MRRKMLForm} />
      <Stack.Screen name="BlastingForm" component={BlastingForm} />
      <Stack.Screen name="MembersForm" component={MembersForm} />
      <Stack.Screen name="LabourForm" component={LabourForm} />

      <Stack.Screen name="MaterialDispatch" component={MaterialDispatchScreen} />
      <Stack.Screen name="MaterialSVIForm" component={MaterialSVIForm} />
      <Stack.Screen name="MaterialMRRForm" component={MaterialMRRForm} />

      <Stack.Screen name="PODISPATCH" component={PODispatchScreen} />
      <Stack.Screen name="OblapuramForm" component={OblapuramForm} />
      <Stack.Screen name="OBLABT" component={OBLABTScreen} />
      <Stack.Screen name="OBLPayments" component={OBLPaymentScreen} />

      {/* ✅ Pending flow */}
      <Stack.Screen name="OBLPendingList" component={OBLPendingListScreen} />
      <Stack.Screen name="OBLPendingEdit" component={OBLPendingEditScreen} />

      {/* Optional future */}
      <Stack.Screen name="KMLForm" component={KMLForm} />
      <Stack.Screen name="PriceForm" component={PriceForm} />
      <Stack.Screen name="KMLABTForm" component={KMLABTForm} />
      <Stack.Screen name="RoyaltyForm" component={RoyaltyForm} />
    </Stack.Navigator>
  );
}
