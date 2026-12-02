import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as api from "../api/paymentReminderAPI";

const getErrorMessage = (error) =>
  error.response?.data?.msg ||
  error.response?.data?.message ||
  (typeof error.response?.data === "string" ? error.response.data : null) ||
  error.message ||
  "Payment reminder request failed.";

export const fetchPaymentReminders = createAsyncThunk(
  "paymentReminders/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      return (await api.getAllPaymentReminders()).data || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const fetchUpcomingPaymentReminders = createAsyncThunk(
  "paymentReminders/fetchUpcoming",
  async (days = 7, { rejectWithValue }) => {
    try {
      return (await api.getUpcomingPaymentReminders(days)).data || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const syncPaymentReminders = createAsyncThunk(
  "paymentReminders/sync",
  async (_, { rejectWithValue }) => {
    try {
      return (await api.syncPaymentReminders()).data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const enablePaymentReminder = createAsyncThunk(
  "paymentReminders/enable",
  async (subscriptionId, { rejectWithValue }) => {
    try {
      return (await api.enablePaymentReminder(subscriptionId)).data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

export const disablePaymentReminder = createAsyncThunk(
  "paymentReminders/disable",
  async (subscriptionId, { rejectWithValue }) => {
    try {
      return (await api.disablePaymentReminder(subscriptionId)).data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  },
);

const initialState = {
  items: [],
  upcoming: [],
  loading: false,
  error: null,
  syncing: false,
};

const paymentReminderSlice = createSlice({
  name: "paymentReminders",
  initialState,
  reducers: {
    clearPaymentReminderError: (state) => {
      state.error = null;
    },
    clearPaymentReminders: (state) => {
      state.items = [];
      state.upcoming = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase("auth/logout", () => initialState)
      .addCase(fetchPaymentReminders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPaymentReminders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload || [];
      })
      .addCase(fetchPaymentReminders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchUpcomingPaymentReminders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUpcomingPaymentReminders.fulfilled, (state, action) => {
        state.loading = false;
        state.upcoming = action.payload || [];
      })
      .addCase(fetchUpcomingPaymentReminders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(syncPaymentReminders.pending, (state) => {
        state.syncing = true;
        state.error = null;
      })
      .addCase(syncPaymentReminders.fulfilled, (state) => {
        state.syncing = false;
      })
      .addCase(syncPaymentReminders.rejected, (state, action) => {
        state.syncing = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(enablePaymentReminder.fulfilled, (state, action) => {
        const reminder = action.payload;
        state.items = [
          reminder,
          ...state.items.filter((item) => item.id !== reminder.id),
        ];
      })
      .addCase(disablePaymentReminder.fulfilled, (state, action) => {
        const reminder = action.payload;
        state.items = state.items.map((item) =>
          item.id === reminder.id ? reminder : item,
        );
        state.upcoming = state.upcoming.filter(
          (item) => item.subscriptionId !== reminder.subscriptionId,
        );
      })
      .addMatcher(
        (action) =>
          [enablePaymentReminder, disablePaymentReminder].some((thunk) =>
            thunk.rejected.match(action),
          ),
        (state, action) => {
          state.error = action.payload || action.error.message;
        },
      );
  },
});

export const { clearPaymentReminderError, clearPaymentReminders } =
  paymentReminderSlice.actions;

export default paymentReminderSlice.reducer;
