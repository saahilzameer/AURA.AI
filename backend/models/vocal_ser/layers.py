import tensorflow as tf
from tensorflow.keras import layers

class DilatedConvBlock(layers.Layer):
    """
    Multi-scale Dilated Convolutional Block.
    Processes input through multiple dilation rates to capture 
    both local and long-range temporal dependencies.
    """
    def __init__(
        self, 
        filters, 
        kernel_size=3, 
        dilation_rates=[1, 2, 4], 
        dropout_rate=0.3, 
        use_residual=True,
        regularizer=None,
        **kwargs
    ):
        super(DilatedConvBlock, self).__init__(**kwargs)
        self.filters = filters
        self.use_residual = use_residual
        
        # Branching convolutions for multi-scale context
        self.conv_branches = []
        for rate in dilation_rates:
            self.conv_branches.append(
                layers.Conv1D(
                    filters=filters // len(dilation_rates),
                    kernel_size=kernel_size,
                    dilation_rate=rate,
                    padding='same',
                    kernel_regularizer=regularizer,
                    use_bias=False
                )
            )
            
        self.bn = layers.BatchNormalization()
        self.relu = layers.ReLU()
        self.dropout = layers.Dropout(dropout_rate)
        
        # Projection layer if filters change or for residual matching
        self.projection = layers.Conv1D(filters, 1, padding='same')

    def call(self, x, training=False):
        residual = x
        
        # Parallel multi-scale convolutions
        branch_outputs = [conv(x) for conv in self.conv_branches]
        x = tf.concat(branch_outputs, axis=-1)
        
        x = self.bn(x, training=training)
        x = self.relu(x)
        x = self.dropout(x, training=training)
        
        if self.use_residual:
            # Match dimensions if necessary
            if residual.shape[-1] != x.shape[-1]:
                residual = self.projection(residual)
            return x + residual
            
        return x

class ResidualBlock(layers.Layer):
    """Standard Residual Bottleneck Block."""
    def __init__(self, filters, kernel_size=3, regularizer=None, **kwargs):
        super(ResidualBlock, self).__init__(**kwargs)
        self.conv1 = layers.Conv1D(filters, 1, padding='same', kernel_regularizer=regularizer)
        self.conv2 = layers.Conv1D(filters, kernel_size, padding='same', kernel_regularizer=regularizer)
        self.conv3 = layers.Conv1D(filters, 1, padding='same', kernel_regularizer=regularizer)
        self.bn = layers.BatchNormalization()
        self.relu = layers.ReLU()

    def call(self, x, training=False):
        residual = x
        x = self.conv1(x)
        x = self.bn(x, training=training)
        x = self.relu(x)
        x = self.conv2(x)
        x = self.bn(x, training=training)
        x = self.relu(x)
        x = self.conv3(x)
        x = self.bn(x, training=training)
        return self.relu(x + residual)
