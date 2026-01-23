import tensorflow as tf
from tensorflow.keras import layers

class MultiHeadSelfAttention(layers.Layer):
    """Standard Multi-Head Attention wrapper."""
    def __init__(self, num_heads, key_dim, dropout=0.1, **kwargs):
        super(MultiHeadSelfAttention, self).__init__(**kwargs)
        self.mha = layers.MultiHeadAttention(num_heads=num_heads, key_dim=key_dim, dropout=dropout)
        self.layernorm = layers.LayerNormalization(epsilon=1e-6)
        self.add = layers.Add()

    def call(self, x, training=False):
        attn_output = self.mha(query=x, value=x, key=x, training=training)
        return self.layernorm(self.add([x, attn_output]))

class TemporalAttentionPooling(layers.Layer):
    """
    Temporal Attention Pooling.
    Uses a learnable context vector to weight time steps before pooling
    to the utterance level.
    """
    def __init__(self, num_heads, key_dim, dropout=0.1, **kwargs):
        super(TemporalAttentionPooling, self).__init__(**kwargs)
        self.mha = layers.MultiHeadAttention(num_heads=num_heads, key_dim=key_dim, dropout=dropout)
        
        # Learnable global context query
        self.q_init = tf.random_normal_initializer()
        self.query = None # Created in build()

    def build(self, input_shape):
        self.query = self.add_weight(
            name="context_query",
            shape=(1, 1, input_shape[-1]),
            initializer=self.q_init,
            trainable=True
        )
        super(TemporalAttentionPooling, self).build(input_shape)

    def call(self, x, training=False):
        # x: (batch, time, features)
        batch_size = tf.shape(x)[0]
        
        # Expand query to match batch size
        q = tf.tile(self.query, [batch_size, 1, 1])
        
        # Attention across time dimension
        # Query (1 step) attends to Value (T steps)
        attn_output = self.mha(
            query=q,
            value=x,
            key=x,
            training=training
        )
        
        # Squeeze the time dimension (which now has size 1)
        # Returns: (batch, features)
        return tf.squeeze(attn_output, axis=1)
